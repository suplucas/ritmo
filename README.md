# Ritmo

Registre quantas vezes você pratica cada hábito e acompanhe as últimas 12 semanas. Na **Home**, toque em um dia para ver o total de ocorrências e quais hábitos contribuíram. Em **Hábitos**, crie um hábito, navegue entre eles e toque em **Registrar** a cada ocorrência.

## Abrir no computador

Com Node.js 22.13 ou superior, inicie o servidor a partir da pasta do projeto.

```sh
npm start
```

Abra [http://localhost:4173](http://localhost:4173). O servidor local usa apenas os módulos do Node.js.

Também é possível servir a aplicação com Docker Compose.

```sh
docker compose up --build -d
```

Abra [http://localhost:8080](http://localhost:8080). Para encerrar, use `docker compose down`. Em instalações com o executável separado, substitua `docker compose` por `docker-compose` nos comandos.

## Hospedar com HTTPS

Use um domínio próprio com registro DNS apontando para o servidor e permita conexões de entrada nas portas TCP 80 e 443. Se o servidor estiver atrás de um roteador, encaminhe essas duas portas. Na pasta do projeto, crie um arquivo `.env` seguindo o exemplo abaixo. Substitua o valor pelo seu domínio, sem protocolo ou caminho.

```dotenv
RITMO_DOMAIN=ritmo.seudominio.com.br
```

Inicie a aplicação com a configuração HTTPS.

```sh
docker compose -f compose.yaml -f compose.https.yaml up --build -d
```

O Caddy solicita e renova o certificado automaticamente. Quando o certificado estiver pronto, abra `https://ritmo.seudominio.com.br` no celular, usando seu domínio. Para acompanhar a emissão, execute `docker compose logs -f ritmo`. Os volumes do Compose guardam os certificados e a configuração do Caddy.

## Instalar e usar offline

1. Abra o endereço HTTPS no celular enquanto estiver conectado e aguarde a primeira carga completa. No computador, o navegador também permite instalação e uso offline em `localhost`.
2. No Android, abra o menu do Chrome e escolha **Instalar aplicativo** ou **Adicionar à tela inicial**. No iPhone, abra o site no Safari, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**. Ative **Abrir como App** se o Safari oferecer essa opção.
3. Abra o Ritmo pelo ícone. Depois da primeira carga, você pode consultar os mapas e registrar ocorrências mesmo em modo avião.

Cada navegador guarda os hábitos e registros em IndexedDB no próprio aparelho. Para continuar com o mesmo histórico, use o mesmo perfil e endereço, incluindo protocolo e porta. Limpar os dados do site apaga o histórico local.

## Atualizar

Depois de obter a nova versão do projeto, repita o comando `up --build -d` usado na instalação. Abra o app com conexão, feche todas as abas e janelas do Ritmo e volte a abri-lo para ativar a versão baixada. Ao distribuir alterações nos arquivos de `public/`, atualize a versão do cache em `public/sw.js`.

## Testar o projeto

```sh
npm install
npx playwright install chromium
npm run lint
npm test
npm run test:e2e
```

A suíte de navegador cria perfis isolados e verifica contagem, persistência e uso offline. Para usar um Chrome já instalado, defina `CHROMIUM_PATH` com o caminho do executável. Para validar a interface de uma instância self-hosted em execução, defina `RITMO_TEST_URL` com seu endereço.

#### Mobile View
<img width="371" height="659" alt="image" src="https://github.com/user-attachments/assets/0af18e93-5870-49fb-b076-8096fb464032" />

#### Web View
<img width="1066" height="821" alt="image" src="https://github.com/user-attachments/assets/10324f91-3a42-4047-962c-3daa3a62bc3e" />

