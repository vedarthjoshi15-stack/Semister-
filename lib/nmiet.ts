import library from "./nmiet.json";
export const programmes = Object.entries(library);
export function departmentId(department = "", semester = "") {
  const normal = (v: string) =>
    v
      .toLowerCase()
      .replace(/and/g, "&")
      .replace(/[^a-z0-9]/g, "");
  const name = normal(department);
  const aliases: Record<string, string> = {
    ce: "comp",
    computer: "comp",
    etc: "entc",
    electronicscomputer: "ece",
    mechanical: "mech",
    computerscienceengineeringartificialintelligence: "cse-ai",
  };
  const id =
    programmes.find(
      ([key, p]) => normal(key) === name || normal(p.name) === name,
    )?.[0] ?? aliases[name];
  if (
    id &&
    programmes.slice(1, 9).some(([key]) => key === id) &&
    /^(1|2|i|ii)$/i.test(semester.trim())
  )
    return "first";
  return id ?? "";
}
