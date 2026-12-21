/** Normaliserar datum/tidsstämpel så att både "yyyy-MM-dd" och "yyyy-MM-dd'T'HH:mm" sorteras kronologiskt. */
export function datumNyckel(v) {
  const s = String(v ?? "").trim().replace(" ", "T");
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00`;
  return s;
}

/** Sorterar annonser nyast först på datum/tidsstämpel, med filnamn som reservelösning. */
export function sorteraAnnonser(lista) {
  return [...lista].sort(
    (a, b) => datumNyckel(b.date).localeCompare(datumNyckel(a.date)) || String(b.fil ?? "").localeCompare(String(a.fil ?? ""))
  );
}
