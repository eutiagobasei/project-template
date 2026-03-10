#!/usr/bin/env ts-node
import * as fs from 'fs';
import * as path from 'path';
import Handlebars from 'handlebars';

interface Field {
  name: string;
  type: string;
  prismaType: string;
  tsType: string;
  isOptional: boolean;
  isRelation: boolean;
  validator: string;
  swaggerType: string;
}

interface ModuleConfig {
  moduleName: string;
  moduleNameLower: string;
  moduleNamePlural: string;
  moduleNamePluralLower: string;
  moduleNameKebab: string;
  fields: Field[];
}

const TYPE_MAPPINGS: Record<string, { prismaType: string; tsType: string; validator: string; swaggerType: string }> = {
  string: { prismaType: 'String', tsType: 'string', validator: '@IsString()', swaggerType: 'string' },
  int: { prismaType: 'Int', tsType: 'number', validator: '@IsInt()', swaggerType: 'number' },
  float: { prismaType: 'Float', tsType: 'number', validator: '@IsNumber()', swaggerType: 'number' },
  boolean: { prismaType: 'Boolean', tsType: 'boolean', validator: '@IsBoolean()', swaggerType: 'boolean' },
  datetime: { prismaType: 'DateTime', tsType: 'Date', validator: '@IsDateString()', swaggerType: 'string' },
  uuid: { prismaType: 'String', tsType: 'string', validator: '@IsUUID()', swaggerType: 'string' },
  json: { prismaType: 'Json', tsType: 'Record<string, unknown>', validator: '@IsObject()', swaggerType: 'object' },
};

function toPascalCase(str: string): string {
  return str
    .replace(/[-_](\w)/g, (_, c) => c.toUpperCase())
    .replace(/^\w/, (c) => c.toUpperCase());
}

function toKebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

function toCamelCase(str: string): string {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

function pluralize(str: string): string {
  if (str.endsWith('y')) {
    return str.slice(0, -1) + 'ies';
  }
  if (str.endsWith('s') || str.endsWith('x') || str.endsWith('ch') || str.endsWith('sh')) {
    return str + 'es';
  }
  return str + 's';
}

function parseFields(fieldsStr: string): Field[] {
  if (!fieldsStr) return [];

  return fieldsStr.split(',').map((field) => {
    const [name, type] = field.trim().split(':');
    const mapping = TYPE_MAPPINGS[type] || TYPE_MAPPINGS.string;
    const isRelation = type === 'uuid';

    return {
      name,
      type,
      prismaType: mapping.prismaType,
      tsType: mapping.tsType,
      isOptional: false,
      isRelation,
      validator: mapping.validator,
      swaggerType: mapping.swaggerType,
    };
  });
}

function loadTemplate(templateName: string): string {
  const templatePath = path.join(__dirname, 'templates', `${templateName}.hbs`);
  return fs.readFileSync(templatePath, 'utf-8');
}

function generateFile(templateName: string, config: ModuleConfig): string {
  const template = loadTemplate(templateName);
  const compiled = Handlebars.compile(template);
  return compiled(config);
}

function createModuleFiles(config: ModuleConfig): void {
  const baseDir = path.join(__dirname, '../../apps/api/src/modules', config.moduleNameKebab);
  const dtoDir = path.join(baseDir, 'dto');

  // Create directories
  fs.mkdirSync(baseDir, { recursive: true });
  fs.mkdirSync(dtoDir, { recursive: true });

  // Generate files
  const files = [
    { name: `${config.moduleNameKebab}.module.ts`, template: 'module' },
    { name: `${config.moduleNameKebab}.controller.ts`, template: 'controller' },
    { name: `${config.moduleNameKebab}.service.ts`, template: 'service' },
    { name: `${config.moduleNameKebab}.controller.spec.ts`, template: 'controller-spec' },
    { name: `dto/create-${config.moduleNameKebab}.dto.ts`, template: 'create-dto' },
    { name: `dto/update-${config.moduleNameKebab}.dto.ts`, template: 'update-dto' },
    { name: `dto/${config.moduleNameKebab}-response.dto.ts`, template: 'response-dto' },
    { name: `dto/index.ts`, template: 'dto-index' },
  ];

  files.forEach(({ name, template }) => {
    const content = generateFile(template, config);
    const filePath = path.join(baseDir, name);
    fs.writeFileSync(filePath, content);
    console.log(`Created: ${filePath}`);
  });

  // Generate Prisma model snippet
  console.log('\n📝 Add this to your prisma/schema.prisma:\n');
  console.log(generatePrismaModel(config));

  console.log('\n📝 Add this import to apps/api/src/app.module.ts:\n');
  console.log(`import { ${config.moduleName}Module } from './modules/${config.moduleNameKebab}/${config.moduleNameKebab}.module';`);
  console.log(`\n// Add to imports array:\n${config.moduleName}Module,`);
}

function generatePrismaModel(config: ModuleConfig): string {
  const fields = config.fields
    .map((f) => `  ${f.name}  ${f.prismaType}${f.isOptional ? '?' : ''}`)
    .join('\n');

  return `model ${config.moduleName} {
  id        String   @id @default(uuid())
${fields}
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("${config.moduleNamePluralLower}")
}`;
}

function main(): void {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Usage: npx ts-node module-generator.ts <ModuleName> [--fields "name:type,name:type"]');
    console.log('\nExample:');
    console.log('  npx ts-node module-generator.ts Product --fields "name:string,price:float,categoryId:uuid"');
    console.log('\nSupported types: string, int, float, boolean, datetime, uuid, json');
    process.exit(1);
  }

  const moduleName = toPascalCase(args[0]);
  const fieldsIndex = args.indexOf('--fields');
  const fieldsStr = fieldsIndex !== -1 ? args[fieldsIndex + 1] : '';

  const config: ModuleConfig = {
    moduleName,
    moduleNameLower: toCamelCase(moduleName),
    moduleNamePlural: pluralize(moduleName),
    moduleNamePluralLower: pluralize(toCamelCase(moduleName)),
    moduleNameKebab: toKebabCase(moduleName),
    fields: parseFields(fieldsStr),
  };

  console.log(`\n🚀 Generating module: ${moduleName}\n`);
  createModuleFiles(config);
  console.log('\n✅ Module generated successfully!');
  console.log('\nNext steps:');
  console.log('1. Add the Prisma model to schema.prisma');
  console.log('2. Run: npm run db:migrate');
  console.log('3. Import the module in app.module.ts');
  console.log('4. Run: npm run lint:fix');
}

main();
