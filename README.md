# AquaProFish

**Gestão • Criação • Comunidade**

Aplicativo para aquaristas e criadores de peixes ornamentais, com versão web instalável (PWA) e aplicativo Android (APK).

## Funcionalidades disponíveis

- Cadastro e login de usuários com Supabase Auth.
- Painel com resumo dos aquários, peixes e tarefas.
- Cadastro e gerenciamento de aquários e peixes.
- Rotina de alimentação, TPA e manutenção.
- Registro da qualidade da água e histórico de testes.
- Reprodução, crias e acompanhamento dos alevinos.
- Registros de saúde dos peixes.
- Equipamentos, manutenções e despesas.
- Diário de fotos.
- Comunidade com publicações, fotos, curtidas e comentários.
- Guia de espécies, compatibilidade e lista de peixes desejados.
- Calculadoras para apoiar o manejo.
- Backup, exportação e importação de dados.
- Contribuição voluntária via Pix e acesso ao Guia Morales para criação de GUPYs.
- Notificações push no APK Android via OneSignal.

## Rodar localmente

Requisitos: Node.js 20 ou superior.

```bash
npm install
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

## Backend e configuração

O projeto utiliza Supabase para autenticação e persistência de dados. As variáveis públicas de conexão devem ser configuradas no ambiente de build, conforme a configuração do projeto. Nunca publique chaves secretas, especialmente a chave service role.

O aplicativo Android inicializa o OneSignal e solicita permissão de notificações. O site/PWA registra o service worker, mas ainda não possui integração completa de push web.

## Publicação

- Site: https://andrino0.github.io/AquaProFish/
- APK mais recente: https://github.com/andrino0/AquaProFish/releases/download/apk-latest/AquaProFish.apk
- Link curto do site: https://is.gd/aquapro
- Link curto do APK: https://is.gd/baixaraquapro

O workflow **Build AquaProFish APK** gera e publica o APK mais recente quando há alterações na branch `main`. Após a conclusão bem-sucedida da publicação, o workflow **Send AquaProFish update notification to all users** envia automaticamente uma notificação aos dispositivos inscritos no OneSignal. Também é possível executá-lo manualmente.

## Limitações conhecidas

- Mensagens privadas entre usuários ainda não estão implementadas.
- O push web/PWA ainda não está integrado ao OneSignal.
- Lembretes de tarefas e alimentação são programados localmente no Android; a alimentação pode ser lembrada diariamente às 09:00, 14:00 e 19:00.
- A entrega de push depende da permissão do usuário e de uma inscrição ativa no OneSignal.

## Créditos

Desenvolvedor: **Andrino Morales Botelho**.

## Licença

A definir pelo mantenedor do projeto.
