# Split

Protótipos em React para o laboratório de Product Design. Não há backend: os dados vêm de mocks locais.

## Como rodar

```bash
npm install
npm run dev
```

## Scripts

| Comando           | O que faz                    |
| ----------------- | ---------------------------- |
| `npm run dev`     | Servidor de desenvolvimento  |
| `npm run build`   | Build de produção em `dist/` |
| `npm run preview` | Serve o build localmente     |
| `npm run lint`    | Verifica o código (oxlint)   |
| `npm run format`  | Formata o código (Prettier)  |

## Estrutura

```
src/
├── app/            # App raiz e rotas (router.jsx)
├── assets/         # Imagens e ícones importados pelo código
├── components/
│   ├── layout/     # Estruturas de página (header, layout)
│   └── ui/         # Componentes reutilizáveis (Button, …)
├── hooks/          # Hooks customizados (useLocalStorage, …)
├── mocks/          # Dados fictícios
├── pages/          # Uma pasta por tela
├── services/       # "API" simulada sobre os mocks
├── styles/         # tokens.css (design tokens) e global.css
└── utils/          # Funções utilitárias puras
```

## Convenções

- Um componente por pasta: `Nome.jsx`, `Nome.module.css` e `index.js`.
- Estilos com CSS Modules, usando as variáveis de `src/styles/tokens.css`.
- Imports absolutos com `@/` (ex.: `import Button from '@/components/ui/Button'`).
- Telas acessam dados só por `src/services/`, nunca direto dos mocks — assim, ligar um backend no futuro só muda essa camada.

## Nova tela

1. Crie `src/pages/MinhaTela/` com `MinhaTela.jsx`, `MinhaTela.module.css` e `index.js`.
2. Registre a rota em `src/app/router.jsx`.
