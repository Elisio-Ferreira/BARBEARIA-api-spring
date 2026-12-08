package br.edu.faculdade.barbearia.dto;

import jakarta.validation.constraints.NotBlank;

public record RefreshEntrada(

        @NotBlank(message = "O refreshToken é obrigatório")
        String refreshToken
) {
}