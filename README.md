# Cria Grupo WhatsApp

Extensão Chrome que cria grupos no WhatsApp via [Evolution API](https://doc.evolution-api.com/v2/en/get-started/introduction).

## Funcionalidades

- Cria grupo com nome, participantes e imagem padrão
- Mínimo 2 números obrigatórios + números extras dinâmicos
- Aplica foto de capa automaticamente após criar o grupo
- Persiste configurações e campos do formulário via `chrome.storage.local`

## Instalação

1. Acesse `chrome://extensions`
2. Ative **Modo desenvolvedor** (canto superior direito)
3. Clique em **Carregar sem compactação**
4. Selecione a pasta do projeto

## Configuração

Na aba **Configurar**:

| Campo | Exemplo |
|---|---|
| URL da API | `https://sua-api.com` |
| Instance Name | `minha-instancia` |
| API Key | `sua-chave-api` |
| Imagem padrão (opcional) | `https://exemplo.com/foto.jpg` |

Clique **Salvar Configurações**.

## Como usar

1. Aba **Criar Grupo**
2. Preencha nome do grupo e ao menos 2 números (com DDI, ex: `5511999999999`)
3. Opcionalmente, adicione mais números com **+ Número**
4. Clique **Criar Grupo**

## Endpoints usados (Evolution API v2)

```
POST /group/create/{instance}
POST /group/updateGroupPicture/{instance}?groupJid={jid}
```

## Requisitos

- Chrome (ou Chromium-based)
- Evolution API v2 rodando e acessível
- Instância WhatsApp conectada na API
