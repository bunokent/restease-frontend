export function ucfirst(value: string) {
  if (! value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export function ucwords(value: string) {
  if (! value) return '';
  return value
    .trim()
    .split(/\s+/)
    .map((word) => ucfirst(word))
    .join(' ');
}
