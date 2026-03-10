# /module - Gerar Módulo CRUD

Gera um módulo CRUD completo para NestJS + Prisma.

## Uso

```
/module <NomeDoModulo> [--fields "campo1:tipo,campo2:tipo"]
```

## Exemplos

```bash
# Módulo simples
/module Product

# Módulo com campos
/module Product --fields "name:string,price:float,categoryId:uuid"
```

## Tipos Suportados

- `string` - String/texto
- `int` - Número inteiro
- `float` - Número decimal
- `boolean` - Verdadeiro/falso
- `datetime` - Data e hora
- `uuid` - UUID (relação)
- `json` - Objeto JSON

## Arquivos Gerados

```
apps/api/src/modules/<module>/
├── <module>.module.ts
├── <module>.controller.ts
├── <module>.service.ts
├── dto/
│   ├── create-<module>.dto.ts
│   ├── update-<module>.dto.ts
│   └── <module>-response.dto.ts
└── <module>.controller.spec.ts
```

## Instruções para Claude

Ao receber este comando:

1. **Parse o nome do módulo** - Converta para kebab-case (arquivo) e PascalCase (classe)
2. **Parse os campos** se fornecidos
3. **Execute o generator**:
   ```bash
   npm run generate:module -- <ModuleName> --fields "<fields>"
   ```
4. **Atualize o Prisma schema** adicionando o model
5. **Rode migrations**:
   ```bash
   npm run db:migrate
   ```
6. **Importe o módulo** em `app.module.ts`
7. **Verifique** rodando `npm run lint` e `npm run test`

## Padrões Obrigatórios

- DTOs separados: Create, Update, Response
- Validação com class-validator
- Documentação Swagger em todos endpoints
- Testes unitários básicos
- Guards de autenticação (exceto listagem pública)
