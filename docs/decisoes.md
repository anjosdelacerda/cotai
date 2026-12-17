# Decisões e correções

Registro das decisões tomadas durante o projeto e das correções feitas, com o motivo de cada uma.

- Estado e ano seguem o playbook (R2 e R9), mesmo quando aceitar vazio.
- O serviço "Clube LIGA" foi mantido como veio nos dados.

## Cotador (etapa 5)

### Correções

**Colar o valor FIPE só com números virava milhões**
- O que aconteceu: colar "7782900" no campo de valor dava R$ 7.782.900,00, e não R$ 77.829,00.
- Como percebi: testando na tela.
- O que mudou: colar passou a valer igual a digitar. Só números contam como centavos, então "7782900" dá R$ 77.829,00. "77.829,00", "R$ 77.829,00", "77829,00" e "77829.00" também dão R$ 77.829,00. Tem teste para cada formato.

**A mensagem de erro continuava depois de o campo ser preenchido**
- O que aconteceu: depois de clicar em "Ver planos" com erro, a mensagem e a borda vermelha ficavam no campo mesmo com o valor já certo.
- Como percebi: testando na tela.
- O que mudou: o erro de cada campo some assim que o valor fica válido. Vale para todos os campos, inclusive os preenchidos pela FIPE e as listas, na nova negociação, em "Editar dados" e na simulação.

**A busca não achava "CLA-200" digitando "cla 200"**
- O que aconteceu: a busca de marca e modelo comparava o texto ao pé da letra.
- Como percebi: testando na tela.
- O que mudou: a busca agora ignora maiúscula, acento, espaço, traço, ponto e barra, e aceita as palavras em qualquer ordem. "urban cla200" também acha. Se a pessoa digita o nome inteiro sem clicar, vale como escolhido. A busca é só da tela; a regra do cálculo não mudou.

**No celular, a barra fixa escondia a lista de cotações geradas**
- O que aconteceu: a barra do "Gerar cotação" cobria "Cotações geradas", no fim da página.
- Como percebi: testando na tela, no celular.
- O que mudou: o espaço reservado no fim da página acompanha a altura real da barra, inclusive com o aviso de duas linhas.

### Decisões

- **Ano vazio é aceito**, como manda a R9. Nesse caso, o ano mínimo não é conferido, e o vendedor vê o aviso "Sem o ano, não dá para confirmar se este veículo é aceito."
- **Dá para gerar a cotação sem plano escolhido**, porque no playbook o plano é opcional. O vendedor vê o aviso "Nenhum plano escolhido: o cliente vai decidir pela proposta."
- **Placa é opcional**, porque o teste não diz que é obrigatória. Quando informada, precisa estar no formato antigo (ABC-1234) ou Mercosul (ABC1D23).

## Funil, cotações e início (etapa 6)

- A mensalidade das listas (funil, cotações e Início) é lida do retrato no servidor; é sempre a final do plano escolhido, com adicionais e cupom. Com muito volume, o próximo passo seria uma view no banco.
- Ir para Venda sem nenhuma cotação com planos pede confirmação em vez de bloquear, porque o teste não define essa regra.
- Mover de etapa tem "Desfazer", porque o teste não define o que fazer com um clique errado. Desfazer é mover de volta: a hora da etapa passa a ser a do desfazer.

**O funil com 5 colunas lado a lado ficava apertado**
- O que aconteceu: o funil começou com as 5 colunas lado a lado, mas na tela de um notebook ficava apertado e difícil de ler.
- Como percebi: testando na tela.
- O que mudou: trocamos por uma etapa por vez, com a quantidade de cada uma sempre visível e um botão que avança a venda com um clique.
