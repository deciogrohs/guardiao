# Checklist para publicação científica

## Antes de publicar

- Confirmar autoria e contribuições humanas, titularidade e autorização de divulgação.
- O código original tem direitos reservados, conforme LICENSE.txt; preservar as licenças de terceiros, inclusive PDF.js (Apache-2.0).
- O ambiente web 3 está implantado em caráter piloto. Concluir testes com PDFs fictícios e perfis de orientadores distintos antes de considerar uma release estável; a versão 3.0.0-rc.2 é candidata a lançamento.
- Conferir que o acervo de publicação não contém TCCs reais, dados pessoais dos usuários, contas, credenciais ou backups.
- Conferir a estrutura, os hashes e os testes no ZIP efetivo que será publicado.

## GitHub

1. Enviar os 34 arquivos mantendo a estrutura de pastas (`api/`, `docs/`, `lib/`, `migrations/`, `public/`, `tests/`). Não enviar apenas o ZIP.
2. Conferir LICENSE.txt, CITATION.cff, .gitignore e MANIFEST.sha256.
3. Conferir o ZIP baixado do GitHub com o manifesto e a versão preparada. Somente publicar após a autorização do titular.
4. Como já existe um registro no Zenodo da primeira release incompleta v3.0.0-rc.1, desativar o arquivamento automático antes de publicar a release v3.0.0-rc.2 e utilizar a opção New version dentro do registro existente, evitando duplicação.
5. Criar a release com a tag v3.0.0-rc.2, identificando-a expressamente como pré-lançamento; utilizar a versão estável somente após validação.

## Zenodo

1. Abrir o registro da versão v3.0.0-rc.1 e selecionar New version. Anexar o ZIP verificado da release v3.0.0-rc.2, removendo do rascunho da nova versão eventual ZIP antigo importado. Não criar depósito independente.
2. Incluir título, autor(es), versão, descrição do estado piloto, palavras-chave e vínculo com o repositório e a release GitHub.
3. Personalizar o campo de licenciamento ANTES de publicar: All Rights Reserved para o código original, conforme LICENSE.txt; declarar também Apache-2.0 para os componentes PDF.js incluídos. Não utilizar CC BY 4.0 como licença geral do código.
4. Conferir o depósito e só então publicar. Verificar o DOI efetivamente emitido.
5. Após a publicação, incorporar o DOI confirmado ao README e ao CITATION.cff do repositório. Preservar a release arquivada e não criar release duplicada apenas para editar metadados.
6. Registrar a produção no Currículo Lattes; o DOI é comprovante complementar e não equivale a registro de propriedade intelectual nem certificação automática para concursos.

Referências oficiais:
- https://help.zenodo.org/docs/deposit/manage-versions/
- https://docs.github.com/en/repositories/archiving-a-github-repository/referencing-and-citing-content
- https://help.zenodo.org/docs/get-started/quickstart/
- https://help.zenodo.org/docs/deposit/describe-records/licenses/
- https://help.zenodo.org/docs/vcs/enable-repository/
