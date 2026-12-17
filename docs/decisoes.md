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

## Proposta pública (etapa 7)

### Correções

**Erro de hidratação na etiqueta "Escolhido" da proposta**
- O que aconteceu: ao abrir /proposta/[codigo], o Next acusava "Hydration failed". O ícone da etiqueta "Escolhido" (um Chip do MUI) não vinha no HTML do servidor, mas o navegador desenhava. A causa era passar um ícone do MUI como prop de um componente do servidor para um componente do MUI. O botão "Falar no WhatsApp" tinha o mesmo risco (ícone no startIcon).
- Como percebi: testando no navegador. Os testes automáticos não pegaram, porque conferem os dados e o HTML do servidor, não a hidratação.
- O que mudou: a etiqueta virou um span simples, só com o texto "Escolhido", sem ícone. O botão do WhatsApp virou um componente do navegador, que recebe só o link e desenha o ícone ele mesmo. O check dos serviços é um svg simples. Nenhum componente do servidor da proposta passa ícone do MUI como prop, e o proposta:conferir confere que o ícone do WhatsApp já vem no HTML do servidor e que não há Chip na proposta.

### Decisões

- **O contato do vendedor é o atual, e os valores são os do retrato.** O preço não muda depois de gravado (R26), mas um telefone antigo deixaria o cliente sem resposta. Por isso nome e WhatsApp vêm do perfil de hoje do vendedor da negociação, e não de quem cotou.
- **A adesão aparece dentro de cada plano**, porque pela R23 ela pode ser combinada plano a plano.
- **Celular, e-mail e placa do cliente não vão para a página pública**, porque quem tiver o link consegue abrir. A página recebe só a PropostaPublica, montada campo a campo: também sem ids, base, tabela, categoria, regional, motivo de fora da tabela e adicionais não marcados.
- **Planos e valores vêm só do retrato gravado.** A proposta não recalcula nada; se a tabela mudar, a proposta continua igual.
- **Código mal formado e código inexistente dão a mesma página 404**, para não dizer se um código existe. O código é conferido (64 hexadecimais minúsculos, como o banco gera) antes de ir ao banco.
- **Fora de buscadores:** noindex e no-referrer na página e também no cabeçalho HTTP de /proposta/, para valer na página de "não encontrada" e para o endereço com o código não ir adiante ao clicar no WhatsApp.
- **O escolhido vem primeiro** e os outros planos mantêm a ordem do retrato. No computador, uma coluna por plano, até 3.
- **A participação aparece uma vez**, ao lado do vendedor, porque é igual em todos os planos (R15).
- **Vencida continua visível**, com o aviso no topo. Na tela da cotação, "Enviar pelo WhatsApp" some e fica a orientação de gerar uma nova; "Copiar link" e "Ver proposta" continuam.
- **Só o WhatsApp registra o envio**, com a hora do servidor. Copiar link não registra, porque não dá para saber se o link foi mandado. O envio não muda a etapa do funil.
- **O WhatsApp do cliente usa o celular do cadastro de hoje** (o da negociação), não o do retrato. Se o cadastro não puder ser lido, usa o do retrato.
- **Link do WhatsApp:** só dígitos; com 10 ou 11 dígitos ganha o 55 na frente (inclusive com DDD 55); com 12 ou 13 começando por 55 fica como está. Qualquer outro formato não gera link e o botão fica desativado com o aviso de corrigir o cadastro.

## Configuração 1 de 2 (etapa 8)

- **O preço do adicional existe no cadastro e em cada plano por regional.** O cálculo usa o do plano, por isso a tela oferece aplicar o preço novo nos dois. A caixa "Aplicar o novo preço nos planos" vem marcada e diz em quantos planos ele está; se hoje os preços forem diferentes entre eles, a mesma caixa avisa, porque aplicar deixa todos iguais. Desmarcada, o preço novo vale só como padrão para quando o adicional entrar em um plano.
- **Só se exclui o que não está em uso**, para não quebrar cotações futuras. Quem barra é a chave estrangeira do banco; a tela explica em português onde o item está em uso (por exemplo, "em 3 usuários e 12 negociações").
- **Criar usuário ficou fora**, porque o playbook não lista usuários entre o que precisa ser editável. Também não se exclui usuário. O admin não pode se desativar nem tirar o próprio papel de admin, conferido no servidor.
- **O id de um item novo vem do nome** (minúsculas, sem acento e com _), com sufixo se já existir. Renomear nunca muda o id, porque o id é o que as outras tabelas e os retratos guardam.
- **O conflito entre adicionais vale para os dois lados**, como no cálculo. É gravado uma vez, num sentido só, e lido nos dois; tirar o conflito apaga a linha nos dois sentidos. Os dados da Liga ficam como vieram enquanto ninguém mexe neles.
- **Cada estado fica em uma regional só (R1).** Na tela, o estado de outra regional aparece bloqueado com o nome dela; no servidor, o pedido é recusado antes de gravar, e o banco também barra.

## Configuração 2 de 2: planos e tabelas de preços (etapa 8)

### Correções

**O Ctrl+C no configuracao:conferir devolvia os preços enquanto o teste ainda mudava a faixa**
- O que aconteceu: na primeira versão, o Ctrl+C começava a devolver os preços na hora, mas o roteiro do teste continuava rodando ao mesmo tempo e mudou a faixa do P01 depois da devolução. A faixa ficou com um plano a menos.
- Como percebi: testando o Ctrl+C de propósito no meio da parte de faixas. O próprio script avisou "os preços da Liga não voltaram por completo" e mostrou o arquivo com os originais.
- O que mudou: devolvi a faixa usando o arquivo e conferi que nada ficou diferente. Agora o Ctrl+C só bloqueia novos pedidos ao app, o roteiro para no passo seguinte e a limpeza de sempre roda uma vez só, no fim. Testei de novo, interrompendo nas faixas e com o plano temporário criado: tudo voltou e o plano foi apagado. A cópia dos originais fica na pasta temporária do sistema e só é apagada quando tudo volta igual.

**Os scripts de conferência tiravam o usuário de teste de todos os aparelhos**
- O que aconteceu: banco:conferir, acesso:conferir e cotador:conferir terminavam com auth.signOut() sem escopo. No Supabase, isso encerra todas as sessões do usuário, não só a do script. Rodar um desses scripts derrubava o login de quem estava usando o mesmo usuário no navegador. Com o app publicado, derrubaria qualquer pessoa usando esse usuário.
- Como percebi: o Nando percebeu testando na tela, quando o login dele no navegador caiu depois de rodar as conferências.
- O que mudou: os três scripts passaram a usar signOut({ scope: "local" }), como a rota /api/sessao já fazia. Agora o script encerra só a própria sessão.

### Decisões

- **Os limites das faixas e o teto não mudam pela tela.** Mudar um limite pode abrir um buraco ou uma sobreposição entre faixas e muda o teto da categoria (R10 e R11), e o teste não pede isso. A tela mostra os limites e o teto só para leitura.
- **Vazio e zero são coisas diferentes.** Mensalidade vazia quer dizer que o plano não é oferecido naquela faixa (R12), e a linha sai do banco; R$ 0,00 é um preço de zero reais. Adesão da faixa vazia usa a padrão da tabela (R14), e a lista mostra "R$ 249,99 (padrão)" para deixar claro qual vale. Plano sem preço aparece como "Não oferecido", nunca como R$ 0,00.
- **Confirmações que evitam erro ao cotar são conferidas no servidor.** Faixa sem nenhum plano (R13) e tabela que deixa a regional sem tabela hoje (R4) voltam 409 com a explicação, e só gravam se o pedido vier de novo com a confirmação. Assim, nem um pedido feito fora da tela grava isso sem querer.
- **O plano que tem preço mas não atende a regional da tabela recebe um aviso na janela da faixa**, porque pela R12 ele precisa das duas coisas para aparecer na cotação.
- **A situação da tabela usa a mesma escolha do cálculo (R4)**, com a data de hoje em São Paulo: "Vigente" é a que o cálculo usaria hoje; "Substituída por uma mais nova" é a que está dentro das datas, mas perde para uma de início mais recente; "Encerrada" e "Futura" vêm das datas.
- **Tabelas e faixas não são criadas, duplicadas nem excluídas pela tela.** Elas vêm dos dados da Liga, e o teste pede só para editar.
- **O tipo de veículo do plano não muda depois de criado**, porque as mensalidades das faixas são da categoria daquele tipo. O servidor recusa o pedido que tentar mudar.
- **Desmarcar uma regional do plano não apaga a composição dela.** Se a regional voltar a ser marcada, os serviços e adicionais estão lá. Para aparecer na cotação, a regional precisa estar marcada.
- **A ordem dos serviços na tela é a ordem da cotação (R18).** Ao gravar, a ordem é renumerada de 1 em diante.
- **Adicional incluído em um plano vem com o preço do cadastro**, que pode ser mudado só naquela regional. Se o preço ficar diferente do cadastro, o campo mostra o do cadastro embaixo.
- **"Copiar de outra regional" só preenche o formulário.** Nada é gravado até clicar em Salvar.
- **Sair da página do plano ou da tabela com mudanças não salvas pede confirmação**, e trocar de regional com a composição alterada também. O aviso vale para os links do app e para fechar ou recarregar a aba. O botão Voltar do navegador não é pego, porque segurá-lo exige mexer no histórico do navegador, o que atrapalha a navegação.
- **No celular, a barra com Salvar fica presa embaixo, acima do menu**, e no fim da página ela para depois do último item, então nunca cobre o último serviço ou adicional.

## Ajustes finais (teste de QA)

### Correções

**O ano digitado não buscava o valor FIPE**
- O que aconteceu: digitar o ano não filtrava a lista nem buscava o valor; um valor antigo da FIPE podia ficar com o ano novo, e uma resposta atrasada de outro ano podia preencher o campo.
- Como percebi: teste de QA.
- O que mudou: a lista filtra pelo que foi digitado. Ano completo que aparece uma vez na lista é escolhido e o valor FIPE é buscado, como no clique. Ano que aparece mais de uma vez (combustíveis ou Zero km) limpa o valor vindo da FIPE e pede para escolher na lista. Ano que não existe, incompleto ou apagado limpa o valor vindo da FIPE. Valor digitado à mão nunca é apagado, e só a resposta do último pedido preenche o campo. A decisão fica numa função pura, com testes.

**A negociação aceitava valor FIPE zero e ano muito à frente**
- O que aconteceu: dava para salvar a negociação com valor FIPE R$ 0,00 e ano até 2100.
- Como percebi: teste de QA.
- O que mudou: na nova negociação e na edição, na tela e no servidor, o valor FIPE precisa ser maior que zero e o ano vai até o próximo ano, pela data de São Paulo. O cálculo e a simulação não mudaram.

**Venda sem plano escolhido passava direto**
- O que aconteceu: a negociação ia para Venda sem aviso quando a última cotação com planos não tinha plano escolhido.
- Como percebi: teste de QA.
- O que mudou: no funil e na negociação, mover para Venda nesse caso pede confirmação: "A última cotação não tem plano escolhido. Marcar como venda mesmo assim?". A confirmação de quando não há cotação com planos continua.

**A negociação ficava sem planos quando o plano lembrado saiu da tabela**
- O que aconteceu: a negociação abre com os ajustes da última cotação com planos. Se o plano dela não existe mais na tabela, o cálculo respondia erro e a tela ficava sem os cartões de plano.
- Como percebi: revisão depois da entrega.
- O que mudou: se a pessoa ainda não mudou nada na tela, os ajustes vieram da última cotação e o cálculo responde erro, a tela passa a usar os ajustes iniciais, uma vez só, sem voltar aos lembrados. Se o erro continuar com os ajustes iniciais, ele aparece como antes. "Fora da tabela" não é erro e não mudou. A condição fica numa função pura, com testes.

**Dava para cadastrar dois adicionais com o mesmo nome**
- O que aconteceu: a configuração aceitava dois adicionais com o mesmo nome, o que confunde na hora de montar planos e cotar.
- Como percebi: estava na lista do que ficou de fora.
- O que mudou: ao criar ou editar um adicional, o servidor confere o nome antes de gravar, sem diferenciar maiúscula, acento e espaço sobrando, e responde 409 "Já existe um adicional com esse nome.", que aparece na janela do formulário. Na edição, o próprio adicional é ignorado e, se o nome não mudou, não há conferência. Números diferentes, como "+15 dias" e "+30 dias", são nomes diferentes. Os outros cadastros não mudaram. A comparação fica numa função pura, com testes.

## O que ficou de fora

- Registrar o motivo da perda ao mover para Perdida.
- Aviso quando duas tabelas da mesma regional têm datas que se cruzam.
- Duplicar uma tabela de preços.
- Criar usuário pela tela; hoje é pelo script `banco:usuarios`.
