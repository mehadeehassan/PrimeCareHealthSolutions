import type { Department } from './types';

/**
 * Backend has no explicit clinical-vs-testing flag on Department, so we infer
 * it from slug/name. Clinical departments have doctors and their own page;
 * testing/lab departments are best explored inside the test catalogue.
 */
const TESTING_KEYWORDS = [
  'lab',
  'laboratory',
  'pathology',
  'histo',
  'cytology',
  'hematology',
  'haematology',
  'microbiology',
  'bacteriology',
  'biochem',
  'chemistry',
  'immunology',
  'serology',
  'coagulation',
  'molecular',
  'blood',
  'transfusion',
  'radiology',
  'imaging',
  'diagnostic',
  'hormone',
  'endocrinology',
  'clinical',
];

export function isTestingDepartment(department: Department): boolean {
  const name = department.name as { en?: string; bn?: string } | string | undefined;
  const nameText = typeof name === 'string' ? name : `${name?.en ?? ''} ${name?.bn ?? ''}`;
  const haystack = `${department.slug} ${nameText}`.toLowerCase();
  return TESTING_KEYWORDS.some((keyword) => haystack.includes(keyword));
}

export function departmentHref(department: Department): string {
  return isTestingDepartment(department)
    ? `/tests?department=${encodeURIComponent(department.id)}`
    : `/departments/${department.slug}`;
}
