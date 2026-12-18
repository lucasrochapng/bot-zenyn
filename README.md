# BOT Zenyn — painel web

Painel estático em HTML/CSS/JavaScript para publicar no GitHub Pages. O bot Discord e a API HTTP são hospedados separadamente.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub, por exemplo `kakele-event-notifier`.
2. Envie `index.html`, `styles.css` e `app.js` para a raiz do repositório.
3. Abra **Settings → Pages**.
4. Em **Build and deployment**, selecione **Deploy from a branch**.
5. Selecione a branch `main` e a pasta `/ (root)`, salve.
6. Aguarde o GitHub informar a URL pública do site.

## Conectar ao bot

Na aba **Conexão do bot**, informe:
- URL pública da API HTTP do bot (ex.: `https://bot.exemplo.com`)
- Chave de administração gerada pelo backend

O painel espera estes endpoints:

| Método | Endpoint | Resposta / função |
|---|---|---|
| GET | `/api/events` | `{ "events": [{ "id": "world-boss", "name": "World Boss", "start_at": "2026-12-15T23:00:00Z", "category": "Boss" }] }` |
| GET | `/api/config` | Objeto de configuração atual |
| PUT | `/api/config` | Recebe e salva o objeto de configuração |
| GET | `/api/discord/channels` | `{ "channels": [{ "id": "123", "name": "eventos" }] }` |

Todos os endpoints devem aceitar `Authorization: Bearer SUA_CHAVE_ADMIN`.
O backend também precisa permitir CORS para o domínio GitHub Pages do painel, incluindo os métodos `GET, PUT, OPTIONS` e os cabeçalhos `Content-Type, Authorization`.

### Exemplo de configuração

```json
{
  "enabled_events": ["world-boss", "monster-invasion"],
  "lead_times": [30, 15, 5],
  "channel_id": "123456789012345678",
  "everyone": true,
  "message_template": "{everyone} **{event_name}** começará em **{minutes} minutos**! (Início: {start_time})"
}
```

## Segurança importante

- **Nunca** coloque o token do bot Discord no site, no GitHub ou no JavaScript do navegador.
- A chave de administração dá acesso para alterar as configurações do bot. Use uma chave longa e aleatória e não a compartilhe.
- Para um projeto com vários administradores, prefira autenticação Discord OAuth2 em vez de uma chave compartilhada.
- O bot deve validar no backend quais canais pertencem ao servidor autorizado e limitar as permissões de configuração.
- Configure a permissão `Mention @everyone, @here, and All Roles` somente se realmente quiser que o bot possa mencionar `@everyone`.
- O painel guarda a URL e a chave de administração no `localStorage` deste navegador. Use somente em um computador confiável.

## Observação sobre a fonte de eventos

O navegador não consulta diretamente o endereço do Kakele. O backend do bot deve buscar e interpretar a fonte oficial:
`https://files.kakele.io/events/south-america-emerald?cache=disable`

Isso evita depender de CORS no navegador e mantém a lógica de agendamento no servidor. Os dados de exemplo do painel aparecem quando a API ainda não está conectada.

## Próxima etapa

Implementar o backend do bot com os quatro endpoints acima, o agendador de alertas, persistência de configurações e controle de duplicidade. O painel está preparado para conversar com esse contrato de API.

## Ícones PNG personalizados dos eventos

1. Coloque os arquivos PNG em `assets/events/`.
2. Abra `event-images.js` e associe o ID do evento ao nome do arquivo, por exemplo:

   ```js
   window.EVENT_IMAGES = {
     "ID_DO_EVENTO": "nome-do-arquivo.png",
   };
   ```

3. Envie a pasta `assets/` e o arquivo `event-images.js` junto com os demais arquivos para o GitHub.

A associação é feita pelo **ID do evento**, não pelo nome exibido. Para trocar uma arte depois, basta substituir o PNG mantendo o mesmo nome. Se não houver imagem cadastrada (ou se o arquivo não for encontrado), o painel mostra o símbolo padrão.

## Ordenação da lista

Os eventos com horário futuro aparecem primeiro, do mais próximo para o mais distante. Eventos sem horário ou com horário já atingido ficam no final da lista.
