export const PERMISSION_GROUPS: Record<string, string[]> = {
  dashboard: ['view'],
  doctors: ['view', 'create', 'update', 'delete', 'publish'],
  departments: ['view', 'create', 'update', 'delete'],
  tests: ['view', 'create', 'update', 'delete', 'publish'],
  testCategories: ['view', 'create', 'update', 'delete'],
  services: ['view', 'create', 'update', 'delete', 'publish'],
  homepage: ['view', 'update'],
  pages: ['view', 'create', 'update', 'delete', 'publish'],
  gallery: ['view', 'create', 'update', 'delete'],
  contactMessages: ['view', 'update', 'delete'],
  faqs: ['view', 'create', 'update', 'delete', 'publish'],
  testimonials: ['view', 'create', 'update', 'delete'],
  translations: ['view', 'update'],
  settings: ['view', 'update'],
  users: ['view', 'create', 'update', 'suspend'],
  roles: ['view', 'create', 'update', 'delete'],
  activityLogs: ['view'],
  uploads: ['create', 'delete'],
};

export const ALL_PERMISSIONS = Object.entries(PERMISSION_GROUPS).flatMap(([resource, actions]) =>
  actions.map((action) => `${resource}.${action}`),
);

const ADMIN_EXCLUDED = new Set([
  'settings.update',
  'users.create',
  'users.update',
  'users.suspend',
  'roles.create',
  'roles.update',
  'roles.delete',
]);

export const DEFAULT_ADMIN_PERMISSIONS = ALL_PERMISSIONS.filter(
  (permission) => !ADMIN_EXCLUDED.has(permission),
);

export function hasPermission(permissions: string[], required: string | string[]): boolean {
  if (permissions.includes('*')) return true;
  const list = Array.isArray(required) ? required : [required];
  return list.every((permission) => permissions.includes(permission));
}

export function permissionsForRole(role: string): string[] {
  if (role === 'super_admin') return ['*'];
  if (role === 'admin') return DEFAULT_ADMIN_PERMISSIONS;
  return [];
}
