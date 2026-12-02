// O que a API atual oferece. Cada chave em false esconde a funcionalidade na tela.
// Quando o back-end ganhar a rota correspondente, troque para true (o código das telas já existe).
export const RECURSOS = {
  trocarSenha: false,     // PUT /perfil/senha
  esqueciSenha: false,    // POST /auth/esqueci-senha e /auth/redefinir-senha
  fotoPerfil: false,      // PUT/DELETE /perfil/foto
  fotoBarbeiro: false,    // PUT/DELETE /barbeiros/{id}/foto
  configuracoes: false,   // GET /configuracoes, PUT /admin/configuracoes
  reativarServico: false, // PATCH /servicos/{id}/reativar
}

// Valores usados quando não há tela/rota de configurações.
export const CONFIG_PADRAO = {
  barbearia: { nome: 'Barber.', telefone: '', endereco: '' },
  funcionamento: [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ dia, aberto: true, abre: '06:00', fecha: '23:30' })),
  diasFechados: [],
  agendamento: { antecedenciaDias: 14, antecedenciaMinimaHoras: 0, cancelamentoAteHoras: 0, confirmacaoAutomatica: false },
}
