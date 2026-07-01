# 📖 Exemplo Passo a Passo

## Passo 1: Acessar o tweakcn

Abra seu navegador e acesse:
```
https://tweakcn.com/editor/theme
```

Você verá um editor visual com:
- Primary Colors (Azul, Rosa, etc)
- Secondary Colors
- Accent Colors  
- Card Colors
- Sidebar Colors
- E muito mais...

---

## Passo 2: Customizar as Cores

Use os color pickers para mudar as cores conforme desejar.

Exemplo de customização:
```
Primary: Mudar de azul para verde
Secondary: Mudar para roxo
Accent: Mudar para laranja
Destructive: Manter vermelho
```

A visualização em tempo real mostra como ficará!

---

## Passo 3: Exportar o Código

1. Procure no topo da página um botão chamado **"Code"**
2. Clique nele
3. Uma caixa de código CSS aparecerá

---

## Passo 4: Copiar o Código

Você verá algo assim:

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
  --chart-1: oklch(0.646 0.222 41.116);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
  --chart-4: oklch(0.828 0.189 84.429);
  --chart-5: oklch(0.769 0.188 70.08);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.97 0 0);
  --sidebar-accent-foreground: oklch(0.205 0 0);
  --sidebar-border: oklch(0.922 0 0);
  --sidebar-ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  /* ... mais variáveis ... */
}
```

**Copie TODO este código** (Ctrl+C)

---

## Passo 5: Abrir o Arquivo de Tema

No seu projeto, abra:

```
📁 themes/
   └─ 📄 default.css
```

---

## Passo 6: Colar o Código

1. Limpe todo o conteúdo do arquivo `default.css`
2. Cole o código que você copiou
3. Salve o arquivo (Ctrl+S)

---

## Passo 7: Pronto! 🎉

Pronto! O tema será aplicado automaticamente.

Você verá as mudanças em tempo real no seu navegador:
- Cores mudam
- Componentes se atualizam
- Interface fica com novo visual

---

## Exemplo Real

### Antes (default.css):
```css
:root {
  --primary: oklch(0.205 0 0);        /* Azul escuro */
  --background: oklch(1 0 0);          /* Branco */
  /* ... */
}
```

### Depois (do tweakcn):
```css
:root {
  --primary: oklch(0.5 0.3 150);       /* Verde vibrante */
  --background: oklch(0.95 0 0);       /* Bege claro */
  /* ... */
}
```

**Resultado**: Interface inteira fica com o novo verde e bege! ✨

---

## Se Quiser Múltiplos Temas

Ao invés de sobrescrever `default.css`, crie novos arquivos:

1. Crie: `themes/tema-verde.css` e cole lá
2. Crie: `themes/tema-roxo.css` e cole lá
3. Crie: `themes/tema-corporativo.css` e cole lá

Depois, em `app/globals.css`, mude a importação:

```css
/* Para usar tema verde: */
@import '../themes/tema-verde.css';

/* Para usar tema roxo: */
@import '../themes/tema-roxo.css';

/* Para usar tema corporativo: */
@import '../themes/tema-corporativo.css';
```

---

## Dicas

✅ **Qual cor copiar?** - Copy todo o bloco, do `:root {` até o último `}`  
✅ **Não funcionou?** - Verifique se colou TODO o código, não parcial  
✅ **Quer reverter?** - Abra git history ou use o `example.css` como referência  
✅ **Tema muito escuro?** - tweakcn tem preview, você já vê como fica  

---

## Próximo Passo

Agora que você entendeu, vá para https://tweakcn.com/editor/theme e comece a criar seu tema personalizado! 🎨
