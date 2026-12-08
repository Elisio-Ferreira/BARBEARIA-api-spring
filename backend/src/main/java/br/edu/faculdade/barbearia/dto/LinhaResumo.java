package br.edu.faculdade.barbearia.dto;

import java.math.BigDecimal;

public record LinhaResumo(
        String chave,
        String nome,
        long quantidade,
        BigDecimal valor
) {
}