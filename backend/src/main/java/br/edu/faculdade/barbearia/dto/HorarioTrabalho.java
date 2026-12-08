package br.edu.faculdade.barbearia.dto;

import java.time.LocalTime;

public record HorarioTrabalho(
        String id,
        int diaSemana,
        LocalTime horaInicio,
        LocalTime horaFim,
        boolean ativo
) {
}