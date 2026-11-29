export type FieldType =
  | 'text'
  | 'textarea'
  | 'localized'
  | 'number'
  | 'boolean'
  | 'select'
  | 'image'
  | 'objectId'
  | 'multiObjectId'
  | 'stringArray'
  | 'quality-exemptions'
  | 'schedule'
  | 'seo';

export interface SelectOption {
  value: string;
  labelKey?: string;
  label?: string;
}

export interface FieldConfig {
  name: string;
  labelKey: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  helpKey?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: SelectOption[];
  optionsSource?: 'departments' | 'testCategories' | 'roles';
  dependsOn?: string;
  folder?: string;
  section?: 'basic' | 'content' | 'publishing' | 'seo' | 'schedule';
}

export type ColumnType =
  | 'localized'
  | 'localizedList'
  | 'text'
  | 'status'
  | 'boolean'
  | 'date'
  | 'number'
  | 'qualityCompleteness'
  | 'qualityReview'
  | 'qualityIssues'
  | 'availability';

export interface ColumnConfig {
  name: string;
  labelKey: string;
  type?: ColumnType;
  hideOnMobile?: boolean;
}

export type StatusType = 'content' | 'active' | 'page' | 'faq';

export interface ResourceConfig {
  key: string;
  endpoint: string;
  titleKey: string;
  subtitleKey: string;
  singularKey: string;
  emptyKey: string;
  deleteTitleKey: string;
  deleteDescriptionKey: string;
  searchPlaceholderKey: string;
  nameField: string;
  nameType: 'localized' | 'text';
  statusField?: string;
  statusType?: StatusType;
  statusOptions?: string[];
  statusPath?: string;
  featuredField?: string;
  visibilityField?: string;
  publishPermission?: string;
  createPermission: string;
  updatePermission: string;
  deletePermission: string;
  columns: ColumnConfig[];
  fields: FieldConfig[];
  defaultValues?: Record<string, unknown>;
  uploadFolder: string;
  extraFilters?: {
    name: string;
    labelKey: string;
    optionsSource: 'departments' | 'testCategories';
  }[];
  sorting?: string[];
}

const CONTENT_STATUSES = ['published', 'draft', 'archived'];

export const RESOURCES: Record<string, ResourceConfig> = {
  doctors: {
    key: 'doctors',
    endpoint: '/api/v1/admin/doctors',
    titleKey: 'admin.resources.doctors.title',
    subtitleKey: 'admin.resources.doctors.subtitle',
    singularKey: 'admin.resources.doctors.singular',
    emptyKey: 'admin.resources.doctors.empty',
    deleteTitleKey: 'admin.resources.doctors.deleteTitle',
    deleteDescriptionKey: 'admin.resources.doctors.deleteDescription',
    searchPlaceholderKey: 'admin.resources.doctors.searchPlaceholder',
    nameField: 'name',
    nameType: 'localized',
    statusField: 'status',
    statusType: 'content',
    statusOptions: CONTENT_STATUSES,
    featuredField: 'featured',
    publishPermission: 'doctors.publish',
    createPermission: 'doctors.create',
    updatePermission: 'doctors.update',
    deletePermission: 'doctors.delete',
    uploadFolder: 'doctors',
    extraFilters: [
      {
        name: 'department',
        labelKey: 'admin.resources.doctors.departmentFilter',
        optionsSource: 'departments',
      },
    ],
    columns: [
      { name: 'name', labelKey: 'admin.fields.name', type: 'localized' },
      {
        name: 'designation',
        labelKey: 'admin.fields.designation',
        type: 'localized',
        hideOnMobile: true,
      },
      { name: 'department', labelKey: 'admin.fields.department', type: 'text', hideOnMobile: true },
      { name: 'status', labelKey: 'admin.fields.status', type: 'status' },
      { name: 'featured', labelKey: 'admin.fields.featured', type: 'boolean', hideOnMobile: true },
      { name: 'updatedAt', labelKey: 'admin.fields.updatedAt', type: 'date', hideOnMobile: true },
    ],
    fields: [
      {
        name: 'name',
        labelKey: 'admin.fields.name',
        type: 'localized',
        required: true,
        max: 200,
        section: 'basic',
      },
      {
        name: 'slug',
        labelKey: 'admin.fields.slug',
        type: 'text',
        max: 200,
        helpKey: 'admin.form.slugHint',
        section: 'basic',
      },
      {
        name: 'department',
        labelKey: 'admin.fields.department',
        type: 'objectId',
        optionsSource: 'departments',
        section: 'basic',
      },
      {
        name: 'designation',
        labelKey: 'admin.fields.designation',
        type: 'localized',
        max: 200,
        section: 'basic',
      },
      {
        name: 'qualification',
        labelKey: 'admin.fields.qualification',
        type: 'localized',
        max: 1000,
        section: 'content',
      },
      {
        name: 'specialization',
        labelKey: 'admin.fields.specialization',
        type: 'localized',
        max: 1000,
        section: 'content',
      },
      {
        name: 'biography',
        labelKey: 'admin.fields.biography',
        type: 'localized',
        max: 10000,
        section: 'content',
      },
      {
        name: 'experienceYears',
        labelKey: 'admin.fields.experienceYears',
        type: 'number',
        min: 0,
        max: 80,
        section: 'basic',
      },
      {
        name: 'registrationNumber',
        labelKey: 'admin.fields.registrationNumber',
        type: 'text',
        max: 100,
        section: 'basic',
      },
      {
        name: 'registrationCouncil',
        labelKey: 'admin.fields.registrationCouncil',
        type: 'text',
        max: 200,
        section: 'basic',
      },
      {
        name: 'image',
        labelKey: 'admin.fields.image',
        type: 'image',
        folder: 'doctors',
        section: 'basic',
      },
      {
        name: 'appointmentPhone',
        labelKey: 'admin.fields.appointmentPhone',
        type: 'text',
        max: 50,
        section: 'basic',
      },
      {
        name: 'whatsapp',
        labelKey: 'admin.fields.whatsapp',
        type: 'text',
        max: 50,
        section: 'basic',
      },
      { name: 'email', labelKey: 'admin.fields.email', type: 'text', max: 254, section: 'basic' },
      {
        name: 'visitingSchedule',
        labelKey: 'admin.fields.visitingSchedule',
        type: 'schedule',
        section: 'schedule',
      },
      {
        name: 'featured',
        labelKey: 'admin.fields.featured',
        type: 'boolean',
        section: 'publishing',
      },
      {
        name: 'status',
        labelKey: 'admin.fields.status',
        type: 'select',
        options: CONTENT_STATUSES.map((s) => ({ value: s, labelKey: `admin.status.${s}` })),
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
    ],
  },
  tests: {
    key: 'tests',
    endpoint: '/api/v1/admin/tests',
    titleKey: 'admin.resources.tests.title',
    subtitleKey: 'admin.resources.tests.subtitle',
    singularKey: 'admin.resources.tests.singular',
    emptyKey: 'admin.resources.tests.empty',
    deleteTitleKey: 'admin.resources.tests.deleteTitle',
    deleteDescriptionKey: 'admin.resources.tests.deleteDescription',
    searchPlaceholderKey: 'admin.resources.tests.searchPlaceholder',
    nameField: 'name',
    nameType: 'localized',
    statusField: 'status',
    statusType: 'content',
    statusOptions: CONTENT_STATUSES,
    featuredField: 'featured',
    publishPermission: 'tests.publish',
    createPermission: 'tests.create',
    updatePermission: 'tests.update',
    deletePermission: 'tests.delete',
    uploadFolder: 'tests',
    sorting: [
      'displayOrder-asc',
      'name-asc',
      'price-asc',
      'price-desc',
      'createdAt-desc',
      'popularity-desc',
      'featured-desc',
      'reportMinutes-asc',
    ],
    extraFilters: [
      {
        name: 'department',
        labelKey: 'admin.resources.doctors.departmentFilter',
        optionsSource: 'departments',
      },
      {
        name: 'category',
        labelKey: 'admin.resources.tests.categoryFilter',
        optionsSource: 'testCategories',
      },
    ],
    columns: [
      { name: 'name', labelKey: 'admin.fields.name', type: 'localized' },
      { name: 'code', labelKey: 'admin.fields.code', type: 'text', hideOnMobile: true },
      {
        name: 'departmentId',
        labelKey: 'admin.fields.department',
        type: 'text',
        hideOnMobile: true,
      },
      {
        name: 'categoryIds',
        labelKey: 'admin.fields.category',
        type: 'localizedList',
        hideOnMobile: true,
      },
      { name: 'price', labelKey: 'admin.fields.price', type: 'number' },
      {
        name: 'dataQuality.completeness',
        labelKey: 'admin.testQuality.completenessLabel',
        type: 'qualityCompleteness',
      },
      {
        name: 'dataQuality.reviewStatus',
        labelKey: 'admin.testQuality.reviewLabel',
        type: 'qualityReview',
        hideOnMobile: true,
      },
      {
        name: 'dataQuality',
        labelKey: 'admin.testQuality.missingFieldsLabel',
        type: 'qualityIssues',
        hideOnMobile: true,
      },
      { name: 'availability', labelKey: 'admin.fields.availability', type: 'availability' },
      { name: 'status', labelKey: 'admin.fields.status', type: 'status' },
      { name: 'featured', labelKey: 'admin.fields.featured', type: 'boolean', hideOnMobile: true },
      { name: 'updatedAt', labelKey: 'admin.fields.updatedAt', type: 'date', hideOnMobile: true },
    ],
    fields: [
      {
        name: 'name',
        labelKey: 'admin.fields.name',
        type: 'localized',
        required: true,
        max: 200,
        section: 'basic',
      },
      {
        name: 'slug',
        labelKey: 'admin.fields.slug',
        type: 'text',
        max: 200,
        helpKey: 'admin.form.slugHint',
        section: 'basic',
      },
      { name: 'code', labelKey: 'admin.fields.code', type: 'text', max: 50, section: 'basic' },
      {
        name: 'departmentId',
        labelKey: 'admin.fields.department',
        type: 'objectId',
        optionsSource: 'departments',
        required: true,
        section: 'basic',
      },
      {
        name: 'categoryIds',
        labelKey: 'admin.fields.category',
        type: 'multiObjectId',
        optionsSource: 'testCategories',
        dependsOn: 'departmentId',
        required: true,
        section: 'basic',
      },
      {
        name: 'price',
        labelKey: 'admin.fields.price',
        type: 'number',
        min: 0,
        max: 10000000,
        section: 'basic',
      },
      {
        name: 'discountPrice',
        labelKey: 'admin.fields.discountPrice',
        type: 'number',
        min: 0,
        max: 10000000,
        section: 'basic',
      },
      {
        name: 'description',
        labelKey: 'admin.fields.description',
        type: 'localized',
        max: 10000,
        section: 'content',
      },
      {
        name: 'preparation',
        labelKey: 'admin.fields.preparation',
        type: 'localized',
        max: 5000,
        section: 'content',
      },
      {
        name: 'image',
        labelKey: 'admin.fields.image',
        type: 'image',
        folder: 'tests',
        section: 'content',
      },
      {
        name: 'sampleType',
        labelKey: 'admin.fields.sampleType',
        type: 'text',
        max: 100,
        section: 'content',
      },
      {
        name: 'specimenType',
        labelKey: 'admin.fields.specimenType',
        type: 'text',
        max: 100,
        section: 'content',
      },
      {
        name: 'sampleRequirements',
        labelKey: 'admin.fields.sampleRequirements',
        type: 'textarea',
        max: 1000,
        section: 'content',
      },
      {
        name: 'dataQualityExemptions',
        labelKey: 'admin.testQuality.exemptionsLabel',
        type: 'quality-exemptions',
        section: 'content',
      },
      {
        name: 'reportDeliveryTime',
        labelKey: 'admin.fields.reportingTime',
        type: 'text',
        max: 100,
        section: 'content',
      },
      {
        name: 'reportDeliveryMinutes',
        labelKey: 'admin.fields.reportingTime',
        type: 'number',
        min: 0,
        max: 525600,
        section: 'content',
      },
      {
        name: 'preparationInstructions',
        labelKey: 'admin.fields.additionalInstructions',
        type: 'textarea',
        max: 5000,
        section: 'content',
        helpKey: 'admin.form.additionalInstructionsHint',
      },
      {
        name: 'preparationInstructionsBn',
        labelKey: 'admin.fields.additionalInstructions',
        type: 'textarea',
        max: 5000,
        section: 'content',
        helpKey: 'admin.form.additionalInstructionsHint',
      },
      {
        name: 'fastingRequired',
        labelKey: 'admin.fields.fastingRequired',
        type: 'boolean',
        section: 'content',
      },
      {
        name: 'fastingHours',
        labelKey: 'admin.fields.fastingHours',
        type: 'number',
        min: 0,
        max: 72,
        section: 'content',
      },
      {
        name: 'keywords',
        labelKey: 'admin.fields.keywords',
        type: 'stringArray',
        section: 'content',
        helpKey: 'admin.form.keywordsHint',
      },
      {
        name: 'featured',
        labelKey: 'admin.fields.featured',
        type: 'boolean',
        section: 'publishing',
      },
      { name: 'popular', labelKey: 'admin.fields.popular', type: 'boolean', section: 'publishing' },
      {
        name: 'availability',
        labelKey: 'admin.fields.availability',
        type: 'boolean',
        section: 'publishing',
      },
      {
        name: 'status',
        labelKey: 'admin.fields.status',
        type: 'select',
        options: CONTENT_STATUSES.map((s) => ({ value: s, labelKey: `admin.status.${s}` })),
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
    ],
  },
  categories: {
    key: 'categories',
    endpoint: '/api/v1/admin/test-categories',
    titleKey: 'admin.resources.categories.title',
    subtitleKey: 'admin.resources.categories.subtitle',
    singularKey: 'admin.resources.categories.singular',
    emptyKey: 'admin.resources.categories.empty',
    deleteTitleKey: 'admin.resources.categories.deleteTitle',
    deleteDescriptionKey: 'admin.resources.categories.deleteDescription',
    searchPlaceholderKey: 'admin.resources.categories.searchPlaceholder',
    nameField: 'name',
    nameType: 'localized',
    statusField: 'status',
    statusType: 'active',
    statusOptions: ['active', 'inactive'],
    statusPath: '',
    createPermission: 'testCategories.create',
    updatePermission: 'testCategories.update',
    deletePermission: 'testCategories.delete',
    uploadFolder: 'test-categories',
    sorting: ['displayOrder-asc', 'name-asc', 'createdAt-desc'],
    extraFilters: [
      {
        name: 'department',
        labelKey: 'admin.resources.doctors.departmentFilter',
        optionsSource: 'departments',
      },
    ],
    columns: [
      { name: 'name', labelKey: 'admin.fields.name', type: 'localized' },
      { name: 'slug', labelKey: 'admin.fields.slug', type: 'text', hideOnMobile: true },
      {
        name: 'departmentId',
        labelKey: 'admin.fields.department',
        type: 'text',
        hideOnMobile: true,
      },
      { name: 'status', labelKey: 'admin.fields.status', type: 'status' },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        hideOnMobile: true,
      },
    ],
    fields: [
      {
        name: 'name',
        labelKey: 'admin.fields.name',
        type: 'localized',
        required: true,
        max: 200,
        section: 'basic',
      },
      {
        name: 'slug',
        labelKey: 'admin.fields.slug',
        type: 'text',
        max: 200,
        helpKey: 'admin.form.slugHint',
        section: 'basic',
      },
      {
        name: 'departmentId',
        labelKey: 'admin.fields.department',
        type: 'objectId',
        optionsSource: 'departments',
        required: true,
        section: 'basic',
      },
      { name: 'code', labelKey: 'admin.fields.code', type: 'text', max: 50, section: 'basic' },
      {
        name: 'description',
        labelKey: 'admin.fields.description',
        type: 'localized',
        max: 5000,
        section: 'content',
      },
      {
        name: 'image',
        labelKey: 'admin.fields.image',
        type: 'image',
        folder: 'test-categories',
        section: 'basic',
      },
      {
        name: 'status',
        labelKey: 'admin.fields.status',
        type: 'select',
        options: [
          { value: 'active', labelKey: 'admin.status.active' },
          { value: 'inactive', labelKey: 'admin.status.inactive' },
        ],
        section: 'publishing',
      },
      {
        name: 'featured',
        labelKey: 'admin.fields.featured',
        type: 'boolean',
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
    ],
    defaultValues: {},
  },
  departments: {
    key: 'departments',
    endpoint: '/api/v1/admin/departments',
    titleKey: 'admin.resources.departments.title',
    subtitleKey: 'admin.resources.departments.subtitle',
    singularKey: 'admin.resources.departments.singular',
    emptyKey: 'admin.resources.departments.empty',
    deleteTitleKey: 'admin.resources.departments.deleteTitle',
    deleteDescriptionKey: 'admin.resources.departments.deleteDescription',
    searchPlaceholderKey: 'admin.resources.departments.searchPlaceholder',
    nameField: 'name',
    nameType: 'localized',
    statusField: 'status',
    statusType: 'active',
    statusOptions: ['active', 'inactive'],
    statusPath: '/status',
    createPermission: 'departments.create',
    updatePermission: 'departments.update',
    deletePermission: 'departments.delete',
    uploadFolder: 'departments',
    sorting: ['displayOrder-asc', 'name-asc', 'createdAt-desc', 'featured-desc'],
    columns: [
      { name: 'name', labelKey: 'admin.fields.name', type: 'localized' },
      { name: 'slug', labelKey: 'admin.fields.slug', type: 'text', hideOnMobile: true },
      { name: 'status', labelKey: 'admin.fields.status', type: 'status' },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        hideOnMobile: true,
      },
    ],
    fields: [
      {
        name: 'name',
        labelKey: 'admin.fields.name',
        type: 'localized',
        required: true,
        max: 200,
        section: 'basic',
      },
      {
        name: 'slug',
        labelKey: 'admin.fields.slug',
        type: 'text',
        max: 200,
        helpKey: 'admin.form.slugHint',
        section: 'basic',
      },
      { name: 'code', labelKey: 'admin.fields.code', type: 'text', max: 50, section: 'basic' },
      {
        name: 'description',
        labelKey: 'admin.fields.description',
        type: 'localized',
        max: 5000,
        section: 'content',
      },
      {
        name: 'image',
        labelKey: 'admin.fields.image',
        type: 'image',
        folder: 'departments',
        section: 'basic',
      },
      { name: 'icon', labelKey: 'admin.fields.icon', type: 'text', max: 100, section: 'basic' },
      {
        name: 'featured',
        labelKey: 'admin.fields.featured',
        type: 'boolean',
        section: 'publishing',
      },
      {
        name: 'status',
        labelKey: 'admin.fields.status',
        type: 'select',
        options: [
          { value: 'active', labelKey: 'admin.status.active' },
          { value: 'inactive', labelKey: 'admin.status.inactive' },
        ],
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
    ],
  },
  services: {
    key: 'services',
    endpoint: '/api/v1/admin/services',
    titleKey: 'admin.resources.services.title',
    subtitleKey: 'admin.resources.services.subtitle',
    singularKey: 'admin.resources.services.singular',
    emptyKey: 'admin.resources.services.empty',
    deleteTitleKey: 'admin.resources.services.deleteTitle',
    deleteDescriptionKey: 'admin.resources.services.deleteDescription',
    searchPlaceholderKey: 'admin.resources.services.searchPlaceholder',
    nameField: 'title',
    nameType: 'localized',
    statusField: 'status',
    statusType: 'content',
    statusOptions: CONTENT_STATUSES,
    featuredField: 'featured',
    publishPermission: 'services.publish',
    createPermission: 'services.create',
    updatePermission: 'services.update',
    deletePermission: 'services.delete',
    uploadFolder: 'services',
    columns: [
      { name: 'title', labelKey: 'admin.fields.title', type: 'localized' },
      { name: 'status', labelKey: 'admin.fields.status', type: 'status' },
      { name: 'featured', labelKey: 'admin.fields.featured', type: 'boolean', hideOnMobile: true },
      { name: 'updatedAt', labelKey: 'admin.fields.updatedAt', type: 'date', hideOnMobile: true },
    ],
    fields: [
      {
        name: 'title',
        labelKey: 'admin.fields.title',
        type: 'localized',
        required: true,
        max: 200,
        section: 'basic',
      },
      {
        name: 'slug',
        labelKey: 'admin.fields.slug',
        type: 'text',
        max: 200,
        helpKey: 'admin.form.slugHint',
        section: 'basic',
      },
      {
        name: 'shortDescription',
        labelKey: 'admin.fields.shortDescription',
        type: 'localized',
        max: 1000,
        section: 'content',
      },
      {
        name: 'description',
        labelKey: 'admin.fields.description',
        type: 'localized',
        max: 10000,
        section: 'content',
      },
      {
        name: 'image',
        labelKey: 'admin.fields.image',
        type: 'image',
        folder: 'services',
        section: 'basic',
      },
      { name: 'icon', labelKey: 'admin.fields.icon', type: 'text', max: 100, section: 'basic' },
      {
        name: 'featured',
        labelKey: 'admin.fields.featured',
        type: 'boolean',
        section: 'publishing',
      },
      {
        name: 'status',
        labelKey: 'admin.fields.status',
        type: 'select',
        options: CONTENT_STATUSES.map((s) => ({ value: s, labelKey: `admin.status.${s}` })),
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
    ],
  },
  pages: {
    key: 'pages',
    endpoint: '/api/v1/admin/pages',
    titleKey: 'admin.resources.pages.title',
    subtitleKey: 'admin.resources.pages.subtitle',
    singularKey: 'admin.resources.pages.singular',
    emptyKey: 'admin.resources.pages.empty',
    deleteTitleKey: 'admin.resources.pages.deleteTitle',
    deleteDescriptionKey: 'admin.resources.pages.deleteDescription',
    searchPlaceholderKey: 'admin.resources.pages.searchPlaceholder',
    nameField: 'title',
    nameType: 'localized',
    statusField: 'status',
    statusType: 'page',
    statusOptions: ['published', 'draft'],
    publishPermission: 'pages.publish',
    createPermission: 'pages.create',
    updatePermission: 'pages.update',
    deletePermission: 'pages.delete',
    uploadFolder: 'pages',
    columns: [
      { name: 'title', labelKey: 'admin.fields.title', type: 'localized' },
      { name: 'slug', labelKey: 'admin.fields.slug', type: 'text', hideOnMobile: true },
      { name: 'type', labelKey: 'admin.fields.type', type: 'text', hideOnMobile: true },
      { name: 'status', labelKey: 'admin.fields.status', type: 'status' },
      { name: 'updatedAt', labelKey: 'admin.fields.updatedAt', type: 'date', hideOnMobile: true },
    ],
    fields: [
      {
        name: 'title',
        labelKey: 'admin.fields.title',
        type: 'localized',
        required: true,
        max: 200,
        section: 'basic',
      },
      {
        name: 'slug',
        labelKey: 'admin.fields.slug',
        type: 'text',
        max: 200,
        helpKey: 'admin.form.slugHint',
        section: 'basic',
      },
      {
        name: 'type',
        labelKey: 'admin.fields.type',
        type: 'select',
        options: ['about', 'contact', 'patient-guide', 'privacy-policy', 'terms', 'custom'].map(
          (s) => ({ value: s, label: s }),
        ),
        section: 'basic',
      },
      {
        name: 'excerpt',
        labelKey: 'admin.fields.excerpt',
        type: 'localized',
        max: 1000,
        section: 'content',
      },
      {
        name: 'content',
        labelKey: 'admin.fields.content',
        type: 'localized',
        max: 50000,
        section: 'content',
      },
      {
        name: 'status',
        labelKey: 'admin.fields.status',
        type: 'select',
        options: [
          { value: 'published', labelKey: 'admin.status.published' },
          { value: 'draft', labelKey: 'admin.status.draft' },
        ],
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
      { name: 'seo', labelKey: 'admin.fields.seo', type: 'seo', section: 'seo' },
    ],
  },
  gallery: {
    key: 'gallery',
    endpoint: '/api/v1/admin/gallery',
    titleKey: 'admin.resources.gallery.title',
    subtitleKey: 'admin.resources.gallery.subtitle',
    singularKey: 'admin.resources.gallery.singular',
    emptyKey: 'admin.resources.gallery.empty',
    deleteTitleKey: 'admin.resources.gallery.deleteTitle',
    deleteDescriptionKey: 'admin.resources.gallery.deleteDescription',
    searchPlaceholderKey: 'admin.resources.gallery.searchPlaceholder',
    nameField: 'title',
    nameType: 'localized',
    statusField: 'status',
    statusType: 'active',
    statusOptions: ['active', 'inactive'],
    statusPath: '',
    createPermission: 'gallery.create',
    updatePermission: 'gallery.update',
    deletePermission: 'gallery.delete',
    uploadFolder: 'gallery',
    columns: [
      { name: 'title', labelKey: 'admin.fields.title', type: 'localized' },
      { name: 'category', labelKey: 'admin.fields.category', type: 'text', hideOnMobile: true },
      { name: 'status', labelKey: 'admin.fields.status', type: 'status' },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        hideOnMobile: true,
      },
    ],
    fields: [
      {
        name: 'title',
        labelKey: 'admin.fields.title',
        type: 'localized',
        required: true,
        max: 200,
        section: 'basic',
      },
      {
        name: 'category',
        labelKey: 'admin.fields.category',
        type: 'text',
        max: 80,
        section: 'basic',
      },
      {
        name: 'image',
        labelKey: 'admin.fields.image',
        type: 'image',
        required: true,
        folder: 'gallery',
        section: 'basic',
      },
      {
        name: 'caption',
        labelKey: 'admin.fields.caption',
        type: 'localized',
        max: 1000,
        section: 'content',
      },
      {
        name: 'status',
        labelKey: 'admin.fields.status',
        type: 'select',
        options: [
          { value: 'active', labelKey: 'admin.status.active' },
          { value: 'inactive', labelKey: 'admin.status.inactive' },
        ],
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
    ],
  },
  faqs: {
    key: 'faqs',
    endpoint: '/api/v1/admin/faqs',
    titleKey: 'admin.resources.faqs.title',
    subtitleKey: 'admin.resources.faqs.subtitle',
    singularKey: 'admin.resources.faqs.singular',
    emptyKey: 'admin.resources.faqs.empty',
    deleteTitleKey: 'admin.resources.faqs.deleteTitle',
    deleteDescriptionKey: 'admin.resources.faqs.deleteDescription',
    searchPlaceholderKey: 'admin.resources.faqs.searchPlaceholder',
    nameField: 'question',
    nameType: 'localized',
    statusField: 'status',
    statusType: 'faq',
    statusOptions: ['published', 'draft'],
    publishPermission: 'faqs.publish',
    createPermission: 'faqs.create',
    updatePermission: 'faqs.update',
    deletePermission: 'faqs.delete',
    uploadFolder: 'gallery',
    columns: [
      { name: 'question', labelKey: 'admin.fields.question', type: 'localized' },
      { name: 'category', labelKey: 'admin.fields.category', type: 'text', hideOnMobile: true },
      { name: 'status', labelKey: 'admin.fields.status', type: 'status' },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        hideOnMobile: true,
      },
    ],
    fields: [
      {
        name: 'question',
        labelKey: 'admin.fields.question',
        type: 'localized',
        required: true,
        max: 1000,
        section: 'basic',
      },
      {
        name: 'answer',
        labelKey: 'admin.fields.answer',
        type: 'localized',
        required: true,
        max: 10000,
        section: 'content',
      },
      {
        name: 'category',
        labelKey: 'admin.fields.category',
        type: 'text',
        max: 80,
        section: 'basic',
      },
      {
        name: 'status',
        labelKey: 'admin.fields.status',
        type: 'select',
        options: [
          { value: 'published', labelKey: 'admin.status.published' },
          { value: 'draft', labelKey: 'admin.status.draft' },
        ],
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
    ],
  },
  testimonials: {
    key: 'testimonials',
    endpoint: '/api/v1/admin/testimonials',
    titleKey: 'admin.resources.testimonials.title',
    subtitleKey: 'admin.resources.testimonials.subtitle',
    singularKey: 'admin.resources.testimonials.singular',
    emptyKey: 'admin.resources.testimonials.empty',
    deleteTitleKey: 'admin.resources.testimonials.deleteTitle',
    deleteDescriptionKey: 'admin.resources.testimonials.deleteDescription',
    searchPlaceholderKey: 'admin.resources.testimonials.searchPlaceholder',
    nameField: 'name',
    nameType: 'text',
    visibilityField: 'isVisible',
    createPermission: 'testimonials.create',
    updatePermission: 'testimonials.update',
    deletePermission: 'testimonials.delete',
    uploadFolder: 'gallery',
    columns: [
      { name: 'name', labelKey: 'admin.fields.name', type: 'text' },
      { name: 'rating', labelKey: 'admin.fields.rating', type: 'number' },
      { name: 'isVisible', labelKey: 'admin.fields.isVisible', type: 'boolean' },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        hideOnMobile: true,
      },
    ],
    fields: [
      {
        name: 'name',
        labelKey: 'admin.fields.name',
        type: 'text',
        required: true,
        max: 120,
        section: 'basic',
      },
      {
        name: 'designation',
        labelKey: 'admin.fields.designation',
        type: 'localized',
        max: 200,
        section: 'basic',
      },
      {
        name: 'message',
        labelKey: 'admin.fields.message',
        type: 'localized',
        required: true,
        max: 3000,
        section: 'content',
      },
      {
        name: 'rating',
        labelKey: 'admin.fields.rating',
        type: 'number',
        min: 1,
        max: 5,
        section: 'basic',
      },
      {
        name: 'image',
        labelKey: 'admin.fields.image',
        type: 'image',
        folder: 'gallery',
        section: 'basic',
      },
      {
        name: 'isVisible',
        labelKey: 'admin.fields.isVisible',
        type: 'boolean',
        section: 'publishing',
      },
      {
        name: 'displayOrder',
        labelKey: 'admin.fields.displayOrder',
        type: 'number',
        min: 0,
        max: 100000,
        section: 'publishing',
      },
    ],
  },
};
