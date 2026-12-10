# Versão em inglês (/en/)

As páginas `en/*.html` são geradas a partir das páginas em português. Não edite o inglês à mão.

Depois de mudar o texto de Início, Sobre, Equipe, Ciência ou Contato:

1. Acrescente ou ajuste a frase em `en.json` (a chave é o texto em português, com espaços normalizados).
2. Rode `python3 _i18n/gera-en.py .` a partir da pasta do site.
3. O script lista o que ficou sem tradução. Nomes próprios, registros e títulos de artigos ficam como estão.

O script também põe o seletor PT | EN e os `hreflang` nas páginas em português. Rodar de novo não duplica nada.
