# GUARDIÃO — Sistema de Verificação de Similaridade e Integridade Acadêmica

Software técnico-científico voltado à comparação textual de trabalhos de conclusão de curso (TCCs) em acervo acadêmico restrito. A solução foi concebida em 2026 por Décio de Oliveira Gröhs para auxiliar a identificação de coincidências textuais entre trabalhos vinculados a diferentes orientadores, com desenvolvimento assistido por inteligência artificial.

**Versão deste pacote:** 3.0.0-rc.2 (candidata a lançamento da revisão web 3).

**Nota da revisão:** esta versão corrige o empacotamento da primeira release pública, que foi criada antes da inclusão do código-fonte completo. Não altera o código executável da revisão web 3.

**Estado:** versão web 3 implantada em 19 de dezembro de 2026 em https://guardiao.hatchable.site, em ambiente piloto destinado a documentos fictícios. A base de documentos permaneceu vazia e as contas autorizadas foram preservadas; verificações de acesso bloquearam requisições anônimas e de conta não autorizada. Ainda não houve homologação institucional, auditoria independente ou validação integral das permissões entre orientadores autenticados.

## Funcionalidades

- Autenticação e perfis de orientador e coordenação.
- Envio de PDF com extração de texto pelo PDF.js no navegador.
- Comparação interna do documento submetido com toda a base.
- Comparação lexical de sequências normalizadas de oito palavras e detecção de arquivos com hash idêntico.
- Relatório de coincidências, com limitação de metadados e trechos conforme autorização.
- Solicitação de acesso excepcional a original de terceiro, com autorização da coordenação por 24 horas.
- Registro de operações e descarte autorizado.
- Avisos de privacidade e minutas de governança para validação institucional.

O percentual é uma medida de cobertura textual, não uma conclusão de plágio. Não há pesquisa automática na internet, detecção confiável de paráfrases ou atribuição de autoria.

## Estrutura e execução

- `api/`: controladores HTTP executados no ambiente Hatchable.
- `lib/`: autenticação lógica, permissões e motor de similaridade.
- `public/`: interface web e PDF.js 4.10.38.
- `migrations/`: definições da base PostgreSQL, sem registros pessoais.
- `hatchable.toml`: configuração da aplicação e do login por convite.
- `docs/`: documentação técnica, dependências e checklist de validação.
- `tests/`: testes isolados do motor e da lógica de autorização.

A execução integral requer o runtime, os serviços gerenciados de autenticação, armazenamento e banco de dados da plataforma Hatchable. Não é uma aplicação Node.js autônoma nem pode ser hospedada apenas por GitHub Pages. A adaptação a outro servidor exige implementar essas dependências e validar o sistema novamente.

Para executar os testes isolados, instale Node.js 20 ou posterior e execute a partir da raiz:

```sh
node --test tests/*.test.mjs
```

## Privacidade

Este pacote não contém TCCs reais, banco de dados, contas, tokens de acesso, senhas ou credenciais. Utilize apenas documentos fictícios durante os testes. A adoção institucional exige definição da base legal, avaliação de segurança, regras de retenção e autorização competente. A documentação disponível na interface é uma minuta, não política aprovada nem certificação de conformidade LGPD.

## Citação

Use o arquivo `CITATION.cff`. O DOI deverá ser incluído após a publicação efetiva da versão no Zenodo. O DOI específico desta revisão deve ser incluído somente após sua publicação efetiva; o registro anterior é preservado como histórico.

## Licenciamento

O código original do GUARDIÃO está sujeito à reserva de direitos autorais (All Rights Reserved), nos termos de [LICENSE.txt](LICENSE.txt), sem concessão de licença geral de código aberto. A publicação para consulta não transfere titularidade nem altera as permissões previstas em lei ou nos termos das plataformas. A biblioteca PDF.js pertence a seus autores e é distribuída sob Apache-2.0; o aviso de licença está em `public/vendor/LICENSE-pdfjs.txt`. A reserva de direitos não se estende a componentes de terceiros. Confirmar a titularidade e a autorização de divulgação antes do depósito científico.
