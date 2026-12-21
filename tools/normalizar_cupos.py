#!/usr/bin/env python3
"""Normaliza cupos.csv a JSON híbrido columnar para la web.

Genera dos archivos en --out (por defecto public/data/):

  dataset.json   Eje temporal compartido + tabla de secciones + series alineadas.
  resumen.json   Métricas agregadas (KPIs, rankings, por materia, por profesor).

Uso:
    python3 tools/normalizar_cupos.py [--input cupos.csv] [--out public/data] [--pretty]

Solo usa la librería estándar de Python.
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

REQUIRED_COLUMNS = [
    "captured_at",
    "ciclo",
    "centro",
    "nrc",
    "clave",
    "materia",
    "seccion",
    "creditos",
    "cupos",
    "disponibles",
    "estatus",
    "profesor",
    "horario",
    "periodo",
]

INT_FIELDS = ("creditos", "cupos", "disponibles")
TEXT_FIELDS = ("ciclo", "centro", "nrc", "clave", "materia", "seccion", "profesor", "horario", "periodo")

TOP_N = 30
SCHEMA_VERSION = 1

ESTADO_NO_HABILITADA = "no_habilitada"
ESTADO_LLENA = "llena"
ESTADO_CON_CUPOS = "con_cupos"
ESTADO_CERRADA = "cerrada"


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--input", default="cupos.csv", type=Path, help="CSV de origen (default: cupos.csv)")
    parser.add_argument("--out", default=Path("public/data"), type=Path, help="Directorio de salida (default: public/data)")
    parser.add_argument("--pretty", action="store_true", help="JSON indentado (más legible, más grande)")
    return parser.parse_args(argv)


def fail(msg: str) -> None:
    print(f"ERROR: {msg}", file=sys.stderr)
    raise SystemExit(1)


def clean_text(value: str | None) -> str | None:
    if value is None:
        return None
    value = value.strip()
    return value or None


def parse_int(value: str | None, field: str, line: int) -> int:
    try:
        return int((value or "").strip())
    except ValueError:
        fail(f"valor no entero en '{field}' (fila {line}): {value!r}")


def load_rows(path: Path) -> list[dict]:
    if not path.is_file():
        fail(f"no existe el archivo de entrada: {path}")
    rows: list[dict] = []
    with path.open(newline="", encoding="utf-8-sig") as fh:
        reader = csv.DictReader(fh)
        fields = reader.fieldnames or []
        missing = [c for c in REQUIRED_COLUMNS if c not in fields]
        if missing:
            fail(f"faltan columnas en el CSV: {', '.join(missing)}")
        extra = [c for c in fields if c not in REQUIRED_COLUMNS]
        if extra:
            print(f"aviso: columnas ignoradas: {', '.join(extra)}")
        for i, raw in enumerate(reader, start=2):
            row = {"captured_at": clean_text(raw.get("captured_at"))}
            if not row["captured_at"]:
                fail(f"captured_at vacío (fila {i})")
            for field in TEXT_FIELDS:
                row[field] = clean_text(raw.get(field))
            if not row["nrc"]:
                fail(f"nrc vacío (fila {i})")
            for field in INT_FIELDS:
                row[field] = parse_int(raw.get(field), field, i)
            rows.append(row)
    if not rows:
        fail("el CSV no contiene filas de datos")
    return rows


def build_model(rows: list[dict]) -> tuple[list[str], list[dict], dict[str, dict], dict[str, int]]:
    seen: set[tuple[str, str]] = set()
    series_raw: dict[str, list[tuple[str, int, int]]] = defaultdict(list)
    meta: dict[str, dict] = {}
    anomalies = Counter()
    ts_set: set[str] = set()

    for row in rows:
        key = (row["captured_at"], row["nrc"])
        if key in seen:
            fail(f"duplicado (captured_at, nrc): {key[0]} / {key[1]}")
        seen.add(key)
        ts_set.add(row["captured_at"])
        if row["disponibles"] > row["cupos"]:
            anomalies["disponibles_mayor_que_cupos"] += 1
        if row["cupos"] < 0 or row["disponibles"] < 0:
            anomalies["valores_negativos"] += 1

        nrc = row["nrc"]
        series_raw[nrc].append((row["captured_at"], row["cupos"], row["disponibles"]))

        entry = meta.get(nrc)
        if entry is None:
            entry = {"nrc": nrc}
            meta[nrc] = entry
        for field in ("ciclo", "centro", "clave", "materia", "seccion", "profesor", "horario", "periodo"):
            new = row[field]
            old = entry.get(field)
            if new is not None and old is not None and new != old:
                anomalies[f"meta_conflicto_{field}"] += 1
            if new is not None:
                entry[field] = new
        creditos = row["creditos"]
        if entry.get("creditos") is not None and entry["creditos"] != creditos:
            anomalies["meta_conflicto_creditos"] += 1
        entry["creditos"] = creditos

    timestamps = sorted(ts_set, key=datetime.fromisoformat)
    index_of = {ts: i for i, ts in enumerate(timestamps)}

    identity: dict[tuple[str, str], str] = {}
    for nrc, entry in meta.items():
        pair = (entry.get("clave") or "", entry.get("seccion") or "")
        other = identity.get(pair)
        if other is not None and other != nrc:
            fail(f"(clave, seccion) ambiguo: {pair} corresponde a NRC {other} y {nrc}")
        identity[pair] = nrc

    sections: list[dict] = []
    series_out: dict[str, dict] = {}
    n = len(timestamps)
    for nrc in sorted(meta, key=lambda k: ((meta[k].get("clave") or ""), (meta[k].get("seccion") or ""), k)):
        cupos: list[int | None] = [None] * n
        disponibles: list[int | None] = [None] * n
        for ts, c, d in series_raw[nrc]:
            j = index_of[ts]
            cupos[j] = c
            disponibles[j] = d
        entry = meta[nrc]
        section = derive_section(nrc, entry, timestamps, cupos, disponibles)
        sections.append(section)
        series_out[nrc] = {"cupos": cupos, "disponibles": disponibles}

    return timestamps, sections, series_out, dict(anomalies)


def derive_section(
    nrc: str,
    meta: dict,
    timestamps: list[str],
    cupos: list[int | None],
    disponibles: list[int | None],
) -> dict:
    present = [i for i, c in enumerate(cupos) if c is not None]
    if not present:
        fail(f"sección sin snapshots: {nrc}")
    first_idx, last_idx = present[0], present[-1]

    habilitada_desde_idx = next((i for i in present if (cupos[i] or 0) > 0), None)
    t_lleno_idx = next(
        (i for i in present if (cupos[i] or 0) > 0 and disponibles[i] == 0),
        None,
    )
    first_observed_cupos = cupos[first_idx] or 0
    habilitacion_tardia = first_observed_cupos == 0 and habilitada_desde_idx is not None

    if habilitada_desde_idx is None:
        estado_final = ESTADO_NO_HABILITADA
    elif (cupos[last_idx] or 0) == 0:
        estado_final = ESTADO_CERRADA
    elif disponibles[last_idx] == 0:
        estado_final = ESTADO_LLENA
    else:
        estado_final = ESTADO_CON_CUPOS

    def ocupados(i: int) -> int:
        c, d = cupos[i], disponibles[i]
        if c is None or d is None:
            return 0
        return c - d

    def pct(i: int) -> float | None:
        c = cupos[i]
        if not c:
            return None
        return round(100.0 * (c - (disponibles[i] or 0)) / c, 2)

    minutos_hasta_llenar: float | None = None
    if t_lleno_idx is not None and habilitada_desde_idx is not None:
        delta = datetime.fromisoformat(timestamps[t_lleno_idx]) - datetime.fromisoformat(timestamps[habilitada_desde_idx])
        minutos_hasta_llenar = round(delta.total_seconds() / 60.0, 1)

    velocidad: float | None = None
    if habilitada_desde_idx is not None:
        end_idx = t_lleno_idx if t_lleno_idx is not None else last_idx
        horas = (
            datetime.fromisoformat(timestamps[end_idx]) - datetime.fromisoformat(timestamps[habilitada_desde_idx])
        ).total_seconds() / 3600.0
        if horas > 0:
            velocidad = round((ocupados(end_idx) - ocupados(habilitada_desde_idx)) / horas, 2)

    llena_desde_inicio = t_lleno_idx is not None and t_lleno_idx == first_idx

    hubo_bajas = any(
        ocupados(present[i + 1]) < ocupados(present[i]) for i in range(len(present) - 1)
    )
    cupos_presentes = [cupos[i] for i in present]
    cambio_capacidad = len(set(cupos_presentes)) > 1

    return {
        "nrc": nrc,
        "clave": meta.get("clave"),
        "materia": meta.get("materia"),
        "seccion": meta.get("seccion"),
        "creditos": meta.get("creditos"),
        "profesor": meta.get("profesor"),
        "horario": meta.get("horario"),
        "periodo": meta.get("periodo"),
        "ciclo": meta.get("ciclo"),
        "centro": meta.get("centro"),
        "primera_aparicion_idx": first_idx,
        "habilitada_desde_idx": habilitada_desde_idx,
        "habilitada_desde": timestamps[habilitada_desde_idx] if habilitada_desde_idx is not None else None,
        "t_lleno_idx": t_lleno_idx,
        "t_lleno": timestamps[t_lleno_idx] if t_lleno_idx is not None else None,
        "llena_desde_inicio": llena_desde_inicio,
        "minutos_hasta_llenar": minutos_hasta_llenar,
        "estado_final": estado_final,
        "habilitacion_tardia": habilitacion_tardia,
        "velocidad": velocidad,
        "hubo_bajas": hubo_bajas,
        "cambio_capacidad": cambio_capacidad,
        "ocupados_inicial": ocupados(first_idx),
        "ocupados_final": ocupados(last_idx),
        "pct_ocupado_inicial": pct(first_idx),
        "pct_ocupado_final": pct(last_idx),
        "delta_ocupados": ocupados(last_idx) - ocupados(first_idx),
        "cupos_inicial": cupos[first_idx],
        "cupos_final": cupos[last_idx],
        "disponibles_final": disponibles[last_idx],
    }


def hour_bucket(iso: str) -> str:
    return f"{datetime.fromisoformat(iso).hour:02d}"


def empty_hour_hist() -> dict[str, int]:
    return {f"{h:02d}": 0 for h in range(24)}


def ranking_entry(section: dict) -> dict:
    return {
        "nrc": section["nrc"],
        "clave": section["clave"],
        "materia": section["materia"],
        "seccion": section["seccion"],
        "profesor": section["profesor"],
        "t_lleno": section["t_lleno"],
        "habilitada_desde": section["habilitada_desde"],
        "minutos_hasta_llenar": section["minutos_hasta_llenar"],
        "velocidad": section["velocidad"],
        "llena_desde_inicio": section["llena_desde_inicio"],
        "cupos_inicial": section["cupos_inicial"],
    }


def build_resumen(timestamps: list[str], sections: list[dict], anomalies: dict[str, int]) -> dict:
    estados = Counter(s["estado_final"] for s in sections)
    llenas = [s for s in sections if s["t_lleno_idx"] is not None]
    habilitadas = [s for s in sections if s["habilitada_desde_idx"] is not None]
    tardias = [s for s in sections if s["habilitacion_tardia"]]
    llenas_ventana = [s for s in llenas if not s["llena_desde_inicio"]]
    llenas_inicio = [s for s in llenas if s["llena_desde_inicio"]]

    t_lleno_by_nrc = {s["nrc"]: s["t_lleno_idx"] for s in sections}

    por_materia: dict[str, dict] = {}
    for s in sections:
        clave = s["clave"] or ""
        m = por_materia.setdefault(
            clave,
            {
                "clave": clave,
                "materia": s["materia"],
                "creditos": s["creditos"],
                "secciones_count": 0,
                "llenas": 0,
                "habilitadas": 0,
                "habilitacion_tardia": 0,
                "secciones": [],
            },
        )
        m["secciones_count"] += 1
        if s["t_lleno_idx"] is not None:
            m["llenas"] += 1
        if s["habilitada_desde_idx"] is not None:
            m["habilitadas"] += 1
        if s["habilitacion_tardia"]:
            m["habilitacion_tardia"] += 1
        m["secciones"].append(s["nrc"])
    for m in por_materia.values():
        m["secciones"].sort(
            key=lambda nrc: (
                t_lleno_by_nrc[nrc] if t_lleno_by_nrc[nrc] is not None else 10**9,
                nrc,
            )
        )

    por_profesor: dict[str, dict] = {}
    for s in sections:
        nombre = s["profesor"]
        if not nombre:
            continue
        p = por_profesor.setdefault(
            nombre,
            {
                "profesor": nombre,
                "secciones_count": 0,
                "secciones_llenas": 0,
                "cupos_totales": 0,
                "ocupados_finales": 0,
                "velocidades": [],
                "materias": set(),
            },
        )
        p["secciones_count"] += 1
        if s["t_lleno_idx"] is not None:
            p["secciones_llenas"] += 1
        p["cupos_totales"] += s["cupos_final"] or 0
        p["ocupados_finales"] += s["ocupados_final"]
        if s["velocidad"] is not None:
            p["velocidades"].append(s["velocidad"])
        if s["clave"]:
            p["materias"].add(s["clave"])

    profes_out: dict[str, dict] = {}
    for nombre in sorted(por_profesor):
        p = por_profesor[nombre]
        cupos_tot = p["cupos_totales"]
        vel = p["velocidades"]
        profes_out[nombre] = {
            "profesor": p["profesor"],
            "secciones_count": p["secciones_count"],
            "secciones_llenas": p["secciones_llenas"],
            "cupos_totales": cupos_tot,
            "ocupados_finales": p["ocupados_finales"],
            "pct_ocupacion_final": round(100.0 * p["ocupados_finales"] / cupos_tot, 2) if cupos_tot else None,
            "velocidad_media": round(sum(vel) / len(vel), 2) if vel else None,
            "materias": sorted(p["materias"]),
        }

    llenados_hist = empty_hour_hist()
    for s in llenas_ventana:
        llenados_hist[hour_bucket(s["t_lleno"])] += 1
    hab_hist = empty_hour_hist()
    for s in habilitadas:
        hab_hist[hour_bucket(s["habilitada_desde"])] += 1
    tardias_hist = empty_hour_hist()
    for s in tardias:
        tardias_hist[hour_bucket(s["habilitada_desde"])] += 1

    primeras = sorted(llenas_ventana, key=lambda s: (s["t_lleno_idx"], s["nrc"]))[:TOP_N]
    rapidas = sorted(
        (s for s in llenas_ventana if s["minutos_hasta_llenar"] is not None),
        key=lambda s: (s["minutos_hasta_llenar"], s["nrc"]),
    )[:TOP_N]
    desde_inicio = sorted(llenas_inicio, key=lambda s: s["nrc"])[:TOP_N]

    materias_out = {
        clave: por_materia[clave]
        for clave in sorted(por_materia, key=lambda k: (por_materia[k]["materia"] or "", k))
    }

    return {
        "meta": {
            "version": SCHEMA_VERSION,
            "timestamps_count": len(timestamps),
            "secciones_count": len(sections),
            "materias_count": len(materias_out),
            "profesores_count": len(profes_out),
            "primera_captura": timestamps[0],
            "ultima_captura": timestamps[-1],
            "top_n": TOP_N,
        },
        "globales": {
            "secciones": len(sections),
            "habilitadas": len(habilitadas),
            "no_habilitadas": estados.get(ESTADO_NO_HABILITADA, 0),
            "llenas": estados.get(ESTADO_LLENA, 0),
            "con_cupos": estados.get(ESTADO_CON_CUPOS, 0),
            "cerradas": estados.get(ESTADO_CERRADA, 0),
            "llegaron_a_llenarse": len(llenas),
            "llenas_desde_inicio": len(llenas_inicio),
            "habilitacion_tardia": len(tardias),
            "con_bajas": sum(1 for s in sections if s["hubo_bajas"]),
            "con_cambio_capacidad": sum(1 for s in sections if s["cambio_capacidad"]),
            "pct_llegaron_a_llenarse": round(100.0 * len(llenas) / len(sections), 2) if sections else 0.0,
        },
        "rankings": {
            "primeras_llenas": [ranking_entry(s) for s in primeras],
            "mas_rapidas": [ranking_entry(s) for s in rapidas],
            "llenas_desde_inicio": [ranking_entry(s) for s in desde_inicio],
        },
        "histogramas": {
            "llenados_por_hora": llenados_hist,
            "habilitaciones_por_hora": hab_hist,
            "habilitaciones_tardias_por_hora": tardias_hist,
        },
        "por_materia": materias_out,
        "por_profesor": profes_out,
        "anomalias": anomalies,
    }


def write_json(path: Path, payload: dict, pretty: bool) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    if pretty:
        text = json.dumps(payload, ensure_ascii=False, indent=2)
    else:
        text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text + "\n", encoding="utf-8")
    return path.stat().st_size


def main(argv: list[str]) -> int:
    args = parse_args(argv)
    csv.field_size_limit(10**7)

    rows = load_rows(args.input)
    timestamps, sections, series, anomalies = build_model(rows)
    resumen = build_resumen(timestamps, sections, anomalies)

    dataset = {
        "meta": {
            "version": SCHEMA_VERSION,
            "fuente": args.input.name,
            "ciclos": sorted({s["ciclo"] for s in sections if s["ciclo"]}),
            "centros": sorted({s["centro"] for s in sections if s["centro"]}),
            "primera_captura": timestamps[0],
            "ultima_captura": timestamps[-1],
            "timestamps_count": len(timestamps),
            "secciones_count": len(sections),
        },
        "timestamps": timestamps,
        "secciones": sections,
        "series": series,
    }

    out_dir: Path = args.out
    size_ds = write_json(out_dir / "dataset.json", dataset, args.pretty)
    size_rs = write_json(out_dir / "resumen.json", resumen, args.pretty)

    estados = Counter(s["estado_final"] for s in sections)
    print("== normalizar_cupos ==")
    print(f"entrada            : {args.input} ({len(rows)} filas)")
    print(f"timestamps         : {len(timestamps)} ({timestamps[0]} -> {timestamps[-1]})")
    print(f"secciones (nrc)    : {len(sections)}")
    print(f"estados finales    : no_habilitada={estados.get(ESTADO_NO_HABILITADA, 0)} "
          f"llena={estados.get(ESTADO_LLENA, 0)} con_cupos={estados.get(ESTADO_CON_CUPOS, 0)} "
          f"cerrada={estados.get(ESTADO_CERRADA, 0)}")
    print(f"habilitacion tardia: {sum(1 for s in sections if s['habilitacion_tardia'])}")
    print(f"llegaron a llenarse: {sum(1 for s in sections if s['t_lleno_idx'] is not None)} "
          f"(desde inicio: {sum(1 for s in sections if s['llena_desde_inicio'])}, "
          f"durante la ventana: {sum(1 for s in sections if s['t_lleno_idx'] is not None and not s['llena_desde_inicio'])})")
    if anomalies:
        print(f"anomalias          : {dict(anomalies)}")
    else:
        print("anomalias          : ninguna")
    print(f"salida             : {out_dir / 'dataset.json'} ({size_ds} bytes)")
    print(f"salida             : {out_dir / 'resumen.json'} ({size_rs} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
