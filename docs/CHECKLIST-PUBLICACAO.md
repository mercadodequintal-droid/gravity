# Checklist de publicação (obrigatório para qualquer IA ou pessoa)

Aprovado pelo dono em 15/12/2026. Vale para **todo envio de código**, seja para o repositório do Viktor ou para o público. Se algum passo falhar, **não envia**: para e avisa o dono.

## Os dois destinos

| O dono fala | Repositório | O que é |
|---|---|---|
| **"manda pro Viktor"** / "desenvolvimento" | `ViktorCHSilveira/Gravity-desenvolvimento` (privado) | Versão de desenvolvimento, compartilhada com o Viktor |
| **"publica pra todos"** / "versão final" | `mercadodequintal-droid/gravity` (público) | O que os usuários baixam: site do iPhone, APK e painel |
| **"manda pros dois"** | os dois | Envia ao do Viktor e publica no público |

"Pode publicar" sozinho **não basta**: a IA pergunta "Mando para o repositório do Viktor (desenvolvimento) ou publico para todos (versão final)?".

## Passo a passo

1. **Destino confirmado** pelas palavras acima.
2. **Primeiro o Viktor, depois todos:** toda versão vai antes para o repositório do Viktor e passa por um teste no celular. Só depois vai para o público, salvo urgência autorizada pelo dono.
3. **Mudanças do Viktor revisadas:** antes de publicar para todos, a IA puxa o repositório do Viktor, mostra ao dono o que mudou e espera aprovação. Nada do Viktor vai para o público sem revisão.
4. **Testes obrigatórios:**
   - teste de regressão: `node tools/teste-regressao.js <pasta> <index.html>` (só "AudioContext is closed" é aceito);
   - prints das telas novas ou alteradas;
   - o painel abre em `painel.html?demo` sem erro;
   - testes da importação: `node tools/teste-importacao-grupo.js`, `teste-importacao-equivalente.js`, `teste-importacao-ja-no-celular.js` `teste-importacao-confira-v2.js` e `teste-importacao-arquivos.js` (nenhum FAIL).
5. **Versão conferida:** `versionCode` sempre **maior** que o anterior (senão o Android não atualiza); `news.js`, a lista de versões do painel (`VERS` em `tools/painel/painel.js`), `ESPECIFICACAO.md` e `CONTINUAR-EM-OUTRA-IA.md` atualizados juntos.
6. **Varredura de segredos** nos arquivos que vão ser enviados: nenhum `.jks`/`.keystore`, "senha", "password", token, chave privada (`BEGIN PRIVATE KEY`), conta de serviço. Achou, para e avisa.
7. **Resumo e confirmação:** a IA mostra ao dono **destino, versão, o que muda e a lista de arquivos**, e só envia depois de o dono responder **"confirmo"**.
8. **Envio:** commit com autoria do dono e as linhas de atribuição da sessão; **nunca** apagar histórico (sem force-push) no público.
9. **Marca da versão** (público): criar a tag `vX.Y.Z` no commit publicado e guardar o APK anterior em `entrega/` para poder voltar.
10. **Conferir o resultado:** o GitHub Actions do público termina com sucesso; o site abre.
11. **Registrar** no histórico abaixo e mandar ao dono a documentação atualizada.

## Plano de volta (se a versão nova der problema)

Republicar a versão anterior **com um número de versão maior** (ex.: deu problema na 0.61.0 → publicar o conteúdo da 0.60.0 como 0.61.1). Usar a tag `vX.Y.Z` para recuperar os arquivos. Nunca reescrever o histórico do repositório.

## Só o dono faz (nenhuma IA faz sozinha)

- aplicar regras do Firebase (sempre com print do dono);
- enviar para a Google Play;
- dar acesso ao painel ou ao GitHub;
- configurar o GitHub (proteções abaixo).

## Proteções recomendadas no GitHub (o dono configura)

- No público: **proibir force-push e apagar a branch principal**; só a conta do dono com permissão de escrita.
- O Viktor escreve só no repositório privado.

## Melhoria contínua

Se a IA encontrar uma nova brecha de segurança ou de processo, **apresenta ao dono antes de publicar** qualquer coisa, com a proposta de regra.

## Histórico de publicações

| Data | Versão | Destino | Commit | Autorizado por |
|---|---|---|---|---|
| 15/12/2026 | 0.60.0 (84) | público | `412dc73` | dono ("pode publicar") |
| 15/12/2026 | documentação (checklist, CLAUDE.md, AGENTS.md) | público | `f97f9c0` | dono ("confirmo") |

| 15/12/2026 | 0.61.0 (85) — fotos da loja | público (sem passar pelo Viktor: repositório dele ainda sem acesso; autorizado pelo dono) | `0ec3eac` | dono ("publica pra todos" + "confirmo") |
| 16/12/2026 | 0.62.0 (86) — importação + Confira o músculo redesenhada | **Viktor** (branch `claude/v0.62-importacao`, PR #4, juntado na `main` em 16/12 com "confirmo" do dono: `927ea03`) | `ce93f33` | dono ("manda pros dois" + "confirmo") |
| 16/12/2026 | 0.62.0 (86) | público | `60159fc` | dono ("manda pros dois" + "confirmo") |
| 16/12/2026 | 0.63.0 (87) — importar Excel e PDF | **Viktor** (branch `claude/v0.63-importar-excel-pdf`, PR #5, juntado na `main` em 16/12 com "confirmo" do dono) | `b9417a3` | dono ("manda pros dois" + "confirmo") |
| 16/12/2026 | 0.63.0 (87) | público | `8e8f944` | dono ("manda pros dois" + "confirmo") |
| 17/12/2026 | 0.64.0 (88) — painel vira ERP (esqueleto) | **Viktor** (branch `erp-esqueleto-v0.64.0`, PR #6, juntado na `main` em 17/12 com "pode juntar" do dono, `5d80cd1`) | `45f0d3b` | dono ("manda pros dois" + "confirmo") |
| 17/12/2026 | 0.64.0 (88) | público | `3a5492d` | dono ("manda pros dois" + "confirmo") |
| 17/12/2026 | 0.65.0 (89) — ERP Sinapse: módulos, temas e Firebase | **Viktor** (branch `erp-sinapse-v0.65.0`, PR #7, juntado na `main` em 17/12 com "pode juntar" do dono, `f0c714a`) | `2df4749` | dono ("manda pros dois" + "confirmo") |
| 17/12/2026 | 0.65.0 (89) | público (GH Actions ok; tag v0.65.0 pendente: push de tag bloqueado nesta sessão) | `2cc31d4` | dono ("manda pros dois" + "confirmo") |
| 22/12/2026 | painel 22/12 (só painel; app continua 0.65.0 (89), sem APK novo: a chave de assinatura não está nesta máquina) — Fiscal, Loja, Equipe, Configurações, Sinapse, Contratos, Financeiro e Relatórios | **Viktor** (branch `erp-painel-2026-12-22`, PR #8, juntado na `main` em 22/12 com "pode juntar" do dono, `80eb221`) | `4d04aa7` | dono ("manda pros dois" + "confirmo") |
| 22/12/2026 | painel 22/12 | público (só painel.js, painel.css, erp.js; GH Actions ok) | `e052c17` | dono ("manda pros dois" + "confirmo") |
| 22/12/2026 | painel 22/12 (2) — Apps da Sinapse e Planos e módulos (só painel; app continua 0.65.0) | **Viktor** (branch `erp-apps-planos-2026-12-22`, PR #9, juntado na `main` em 22/12 com "pode juntar" do dono, `b0db8eb`) | `5bc8bb6` | dono ("manda pros dois" + "confirmo") |
| 22/12/2026 | painel 22/12 (2) | público (só painel.js, painel.css, erp.js; GH Actions ok) | `87441db` | dono ("manda pros dois" + "confirmo") |
| 23/12/2026 | painel 23/12 — temas Menu A: Marinho refinado, Grafite Carbono, Black Edition (só painel; app continua 0.65.0) | **Viktor** (branch `erp-temas-menu-a-2026-12-23`, PR #10, juntado na `main` em 23/12 com "pode juntar" do dono, `e476c76`) | `ee1b247` | dono ("manda pros dois" + "confirmo") |
| 23/12/2026 | painel 23/12 | público (só painel.js, painel.css; GH Actions ok) | `a2c291f` | dono ("manda pros dois" + "confirmo") |
| 23/12/2026 | painel 23/12 (2) — barra de rolagem fina (só painel.css; app continua 0.65.0) | **Viktor** (branch `erp-barra-rolagem-2026-12-23`, PR #11, juntado na `main` em 23/12 com "pode juntar" do dono, `72fc7bf`) | `174a9b5` | dono ("manda pros dois" + "confirmo") |
| 23/12/2026 | painel 23/12 (2) | público (só painel.css; GH Actions ok) | `09c5e9f` | dono ("manda pros dois" + "confirmo") |
| 23/12/2026 | painel 23/12 (3) — seis temas do kit: Pulso, Olimpo, Mach, Aurora, Áurea, Tsuru, com banners (só painel; app continua 0.65.0) | **Viktor** (branch `erp-temas-kit-2026-12-23`, PR #12, juntado na `main` em 23/12 com "pode juntar" do dono, `545d146`) | `63e630a` | dono ("manda pros dois" + "confirmo") |
| 23/12/2026 | painel 23/12 (3) | público (painel.js, erp.js, painel.html, painel.css, painel-temas.css, painel-assets/temas/; GH Actions ok) | `4cabe6e` | dono ("manda pros dois" + "confirmo") |
| 24/12/2026 | painel 24/12 — ERP item 2, Bloco D (21 telas), temas Maré e Órbita, remoção de Black Edition/Mach/Áurea, efeitos dos banners (só painel; app continua 0.65.0) | **Viktor** (branch `erp-bloco-d-temas-2026-12-24`, PR #13, juntado na `main` em 24/12 com "pode juntar" do dono, `a53f4f1`) | `1bf9d16` | dono ("manda pros dois" + "confirmo") |
| 24/12/2026 | painel 24/12 | público (erp.js, painel.js, painel.css, painel.html, painel-duo.css, painel-temas-fx.css, painel-assets/bodoni-moda; GH Actions ok) | `0666e72` | dono ("manda pros dois" + "confirmo") |

**Pendente:** a tag `v0.60.0` (commit `412dc73`) foi criada localmente, mas o envio da tag ao GitHub foi recusado pelo ambiente; precisa ser enviada quando houver permissão.
