# Segurança do Firestore

Este projeto usa Firebase Authentication e Cloud Firestore. A proteção dos
dados não depende de esconder a configuração web do Firebase — ela é pública
por desenho — e sim das regras de acesso do Firestore.

## Princípio: autenticado ≠ autorizado

Estar logado não basta para acessar os dados. Além de uma sessão válida, o
usuário precisa estar na lista de administradores do sistema. Uma conta
criada fora dessa lista não lê, não escreve e não apaga nenhum documento.

## Desenho da regra

- Coleção `admins`: um documento por usuário autorizado, com o ID do
  documento igual ao UID do usuário no Firebase Authentication.
- A coleção `admins` é inacessível pelo site (`allow read, write: if false`);
  ela só é gerenciada pelo console do Firebase, por quem administra o
  projeto.
- Todas as demais coleções exigem login **e** a existência do documento do
  usuário em `admins`:

```javascript
function isAdmin() {
  return request.auth != null
    && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
}

match /{document=**} {
  allow read, write: if isAdmin();
}
```

A regra completa e vigente está em [`firestore.rules`](../firestore.rules),
na raiz do repositório.

## Como aplicar

1. No console do Firebase, em Authentication, confirme os usuários
   existentes e desative o cadastro público de novos usuários.
2. No Firestore, crie a coleção `admins` e, dentro dela, um documento com
   ID igual ao UID de cada usuário autorizado.
3. Publique as regras de `firestore.rules` (Firestore → Rules → Publish, ou
   via Firebase CLI).
4. Teste com um usuário autorizado: o sistema deve carregar normalmente.
   Um usuário fora da lista deve ter o acesso negado.

## Observações

- Nunca coloque a lista de autorizados por e-mail nas regras: isso exporia
  endereços no repositório. O UID em `admins` evita essa exposição.
- Credenciais de serviço (service account) nunca vão para o repositório nem
  para o navegador; o site usa apenas a configuração web pública do
  Firebase, protegida pelas regras acima.
