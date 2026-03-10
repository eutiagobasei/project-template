# /review - Code Review

Executa code review nos arquivos modificados.

## Uso

```
/review [caminho]
```

## Exemplos

```bash
# Review de todos arquivos modificados
/review

# Review de arquivo específico
/review apps/api/src/modules/users/users.service.ts

# Review de diretório
/review apps/api/src/modules/products/
```

## Instruções para Claude

Ao receber este comando:

1. **Identifique arquivos** a revisar:
   - Se caminho especificado: use-o
   - Senão: use `git diff --name-only`

2. **Para cada arquivo**, analise:

### Checklist de Review

#### Segurança (CRÍTICO)
- [ ] Sem secrets hardcoded
- [ ] Inputs validados
- [ ] SQL injection prevenido
- [ ] XSS prevenido
- [ ] Autenticação/autorização verificada

#### Qualidade de Código
- [ ] Funções < 50 linhas
- [ ] Arquivos < 800 linhas
- [ ] Nesting < 4 níveis
- [ ] Nomes descritivos
- [ ] Sem código duplicado

#### TypeScript
- [ ] Tipos explícitos (sem `any`)
- [ ] Null safety
- [ ] Imutabilidade respeitada

#### Padrões do Projeto
- [ ] DTOs corretos
- [ ] Error handling apropriado
- [ ] Guards aplicados
- [ ] Swagger documentado

#### Testes
- [ ] Testes existem
- [ ] Cobertura > 80%
- [ ] Casos edge cobertos

3. **Gere relatório**:

```markdown
# Code Review: <arquivo>

## Resumo
- Severidade: [CRÍTICO | ALTO | MÉDIO | BAIXO]
- Issues: X críticos, Y altos, Z médios

## Issues Encontrados

### [CRÍTICO] <título>
- **Linha**: X
- **Problema**: ...
- **Solução**: ...

### [ALTO] <título>
...

## Sugestões de Melhoria
...

## Aprovado: [SIM | NÃO - requer correções]
```

4. **Se houver issues CRÍTICOS**, NÃO aprove e solicite correções
