# /plan - Planejar Feature

Cria um plano detalhado para implementação de uma feature.

## Uso

```
/plan <descrição da feature>
```

## Exemplo

```
/plan Implementar sistema de notificações push
```

## Instruções para Claude

Ao receber este comando:

1. **Analise a feature** - Entenda escopo e requisitos
2. **Pesquise o codebase** - Identifique código relacionado
3. **Crie o plano** seguindo este formato:

```markdown
# Plano: <Nome da Feature>

## Objetivo
[Descrição clara do que será implementado]

## Análise de Impacto
- Arquivos afetados: [lista]
- Dependências novas: [lista]
- Migrations necessárias: [sim/não]

## Fases de Implementação

### Fase 1: [Nome]
- [ ] Tarefa 1
- [ ] Tarefa 2

### Fase 2: [Nome]
- [ ] Tarefa 1
- [ ] Tarefa 2

## Riscos e Mitigações
| Risco | Mitigação |
|-------|-----------|
| ... | ... |

## Testes Necessários
- [ ] Unitários: [descrição]
- [ ] Integração: [descrição]
- [ ] E2E: [descrição]

## Critérios de Aceite
- [ ] Critério 1
- [ ] Critério 2
```

4. **Aguarde aprovação** antes de implementar
5. **Use TodoWrite** para rastrear progresso

## Workflow

1. `/plan <feature>` → Gera plano
2. Usuário aprova ou ajusta
3. Implementação fase por fase
4. Code review após cada fase
5. Testes e verificação final
