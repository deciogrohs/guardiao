# Documentação técnica e manual de utilização

**Produto:** GUARDIÃO — Sistema de Verificação de Similaridade e Integridade Acadêmica  
**Proponente:** Décio de Oliveira Gröhs  
**Ano de desenvolvimento:** 2026  
**Versão documental:** 3.0.0-rc.2 (candidata a lançamento web)

## 1. Problema e objetivo

A reutilização de um TCC previamente submetido por outro estudante pode passar despercebida quando os trabalhos são avaliados por orientadores e bancas diferentes. O GUARDIÃO propõe uma base institucional de comparação centralizada, preservando a diferenciação dos perfis de acesso.

## 2. Fluxo operacional

1. O proprietário autoriza uma conta de coordenação. A coordenação autoriza endereços de orientadores por convite. O login é individual, por código enviado ao e-mail cadastrado.
2. No painel, o orientador seleciona "Enviar TCC", escolhe PDF fictício e preenche título, estudante fictício, orientação, turma e situação. O limite atual é de 5 MB por PDF e 400 mil caracteres extraídos. PDFs digitalizados exigem OCR prévio.
3. O navegador extrai o texto, utilizando PDF.js. O servidor verifica formato e tamanho, registra o hash SHA-256 do arquivo e o texto processado, e compara o novo documento com todos os demais no acervo.
4. O menu Verificação apresenta os pares autorizados e os percentuais de cobertura de cada documento. O orientador consulta relatórios vinculados aos seus envios; a coordenação pode consultar o acervo completo.
5. Na revisão 3, o documento de outro orientador é representado por um código interno, com restrição de identidade, metadados e trechos. Se necessário, o orientador pode solicitar acesso excepcional ao PDF à coordenação. A autorização é específica e válida por 24 horas, podendo ser revogada.
6. A coordenação analisa os indícios contextualizados. Não existe reprovação automática nem afirmação conclusiva de plágio.
7. O descarte demanda autorização institucional e confirmação expressa, excluindo PDF, conteúdo textual e comparações da base ativa. A política de retenção e o tratamento de backups dependem de decisão institucional.

## 3. Motor de comparação

O texto é normalizado para minúsculas, com remoção de marcas de acentuação na comparação. O mecanismo gera conjuntos de janelas consecutivas de oito palavras. As janelas comuns são localizadas nos dois documentos e reunidas em intervalos. Para cada documento, o índice é calculado pela proporção de palavras cobertas pelos intervalos coincidentes em relação ao total de palavras analisadas.

A identidade do PDF é verificada por hash SHA-256 do arquivo, diferentemente da coincidência textual, que pode ocorrer entre arquivos fisicamente diferentes.

O algoritmo tenta excluir referências bibliográficas quando encontra um cabeçalho compatível após a parte inicial do documento. Cabeçalhos, citações, expressões repetidas e modelos institucionais podem produzir coincidências legítimas.

## 4. Arquitetura e dependências

- Interface em HTML, CSS e JavaScript.
- PDF.js 4.10.38 para extração do texto.
- JavaScript no runtime Hatchable, com autenticação por convite e serviços gerenciados.
- Banco de dados PostgreSQL, com migrações declaradas em `migrations/`.
- Armazenamento privado de objetos e recuperação dos PDFs através de endpoint autorizado.
- Consulta global no servidor; relatório restrito em função do vínculo com o documento.

A instalação em hospedagem institucional diferente exige adequação dos serviços gerenciados. Não divulgar credenciais, dados de estudantes ou participantes da pesquisa, registros de usuários, URLs assinadas nem cópias do acervo.

## 5. Validação e limitações

Os testes automatizados do pacote utilizam texto fictício e uma substituição simulada do SDK para testar rotinas sem acesso à base real. A demonstração institucional deve acrescentar quatro PDFs fictícios (dois idênticos, dois distintos), contas de orientadores independentes e uma conta de coordenação.

A versão 3 não está homologada para TCCs reais. A extração de texto acontece no cliente e sua integridade deve ser validada adicionalmente antes de produção, pois uma requisição modificada pode separar o texto enviado do PDF. É necessário testar cargas grandes, permissões em ambiente real, descarte, backups, segurança da infraestrutura e governança LGPD.

## 6. Reconhecimento da produção

A contribuição de Décio de Oliveira Gröhs consiste na concepção, definição dos requisitos e validação da solução com assistência de ferramentas de inteligência artificial na implementação. Identificar outras contribuições humanas e confirmar a titularidade e a autorização de divulgação antes da publicação. Foi adotada a reserva de direitos autorais para o código original, sem prejuízo das licenças de terceiros, conforme LICENSE.txt na raiz do repositório. A publicação no repositório e o DOI não equivalem a registro de propriedade intelectual, homologação institucional ou certificação LGPD.
