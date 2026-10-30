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

export interface PersonNameParts {
  f_name?: string | null;
  m_name?: string | null;
  l_name?: string | null;
}

/**
 * Full display name in "last, first, middle" format.
 *
 * "Dela Cruz, Juan, Santos" — the middle part is omitted when not provided,
 * and a missing last name degrades to "first middle" without a leading comma.
 */
export function formatPersonName(parts?: PersonNameParts | null): string {
  if (! parts) return '';

  const last = parts.l_name?.trim() ?? '';
  const first = parts.f_name?.trim() ?? '';
  const middle = parts.m_name?.trim() ?? '';
  const given = [first, middle].filter(Boolean).join(' ');

  if (last && first && middle) return `${last}, ${first}, ${middle}`;
  if (last && first) return `${last}, ${first}`;
  if (last && middle) return `${last}, ${middle}`;
  if (last) return last;
  return given;
}

/**
 * Compact display name in "last, first M." format for tables and lists.
 * The middle initial is only appended when a middle name exists.
 */
export function formatPersonNameWithInitial(parts?: PersonNameParts | null): string {
  if (! parts) return '';

  const last = parts.l_name?.trim() ?? '';
  const first = parts.f_name?.trim() ?? '';
  const middleInitial = parts.m_name?.trim().charAt(0).toUpperCase() ?? '';
  const given = first
    ? `${first}${middleInitial ? ` ${middleInitial}.` : ''}`
    : middleInitial
      ? `${middleInitial}.`
      : '';

  if (last && given) return `${last}, ${given}`;
  if (last) return last;
  return given;
}
