// Uppgifter som räknas fram vid varje bygge.
export default function () {
  const nu = new Date();
  return { ar: nu.getFullYear(), datum: nu.toISOString().slice(0, 10) };
}
