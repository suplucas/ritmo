# Ritmo

Uma PWA pessoal em português para registrar hábitos. Na Home, cada dia das últimas 12 semanas recebe uma cor conforme o número total de ocorrências. Selecionar o dia revela o total e os hábitos que contribuíram.

A tela Hábitos mostra um hábito por vez, com navegação por gesto, setas e teclado, mapa individual, contagem de hoje e botão Registrar. Cada toque soma uma ocorrência, inclusive repetições no mesmo dia. Criar hábito exige apenas o nome e abre o mapa vazio desse hábito.

O navegador guarda hábitos e contagens por data local em IndexedDB. Os dados sobrevivem a recargas e ao fechamento do navegador. Cada perfil e endereço mantém seu histórico. O app começa com o histórico vazio. A instalação e a abertura offline dependem de uma primeira carga completa em contexto seguro.

A distribuição self-hosted serve arquivos estáticos, com opção de Docker Compose e HTTPS para acesso pelo celular. O servidor distribui a aplicação. O histórico pessoal fica no aparelho.
