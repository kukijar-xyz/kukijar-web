export function initialsFor(name: string) {
  const words = name.trim().split(/\s+/).slice(0, 2);

  let initials: string;
  if (words.length === 1) {
    initials = Array.from(words[0]).slice(0, 2).join("");
  } else {
    initials = words.map((x) => Array.from(x)[0]).join("");
  }

  return initials.toUpperCase();
}
