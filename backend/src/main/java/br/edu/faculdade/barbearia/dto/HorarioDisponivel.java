package br.edu.faculdade.barbearia.dto;

import java.time.LocalDateTime;

public record HorarioDisponivel(
        LocalDateTime inicio,
        LocalDateTime fim
) {
}