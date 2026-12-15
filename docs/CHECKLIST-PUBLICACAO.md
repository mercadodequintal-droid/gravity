# Checklist de publicação (obrigatório para qualquer IA ou pessoa)

Aprovado pelo dono em 15/12/2026. Vale para **todo envio de código**, seja para o repositório do Viktor ou para o público. Se algum passo falhar, **não envia**: para e avisa o dono.

## Os dois destinos

| O dono fala | Repositório | O que é |
|---|---|---|
| **"manda pro Viktor"** / "desenvolvimento" | repositório privado do Viktor | Versão de desenvolvimento, compartilhada com o Viktor |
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
   - o painel abre em `painel.html?demo` sem erro.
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
| 15/12/2026 | documentação (checklist) | público | — | dono |
