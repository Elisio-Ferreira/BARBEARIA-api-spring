package br.edu.faculdade.barbearia.dto;

import java.math.BigDecimal;

public record ServicoAgendavel(
        String id,
        String nome,
        BigDecimal preco,
        int duracaoMinutos,
        boolean ativo
) {
}