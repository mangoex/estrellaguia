"""Exact Estrella Guía questionnaires extracted from reference Excel workbooks."""

ORG_DEFAULT_AREAS = [
    "Administración",
    "Educación continua",
    "Vinculación",
    "Comunicación y multimedia",
    "Recaudación",
    "AFYCC",
]

CLIMA_DIMENSIONS = [
    "Trabajo en equipo",
    "Comunicación",
    "Visión estratégica",
    "Ambiente de trabajo",
    "Motivación y reconocimiento",
    "Capacitación y formación",
    "Liderazgo",
    "Condiciones de trabajo",
]

CLIMA_SCALE_CONFIG = {
    "type": "likert_4",
    "min": 1,
    "max": 4,
    "favorable_min": 3,
    "scoring_mode": "favorability_pct",
    "labels": {
        "1": "Totalmente en desacuerdo",
        "2": "En desacuerdo",
        "3": "De acuerdo",
        "4": "Totalmente de acuerdo",
    },
}

CLIMA_REPORT_CONFIG = {
    "alert_threshold": 80.0,
    "small_sample_threshold": 3,
    "show_heatmap": True,
    "show_area_mentions": True,
    "show_satisfaction": True,
}

CLIMA_QUESTIONS = [
    # 1. Trabajo en equipo (3 closed + 1 area_select)
    {
        "id": "c_te_1",
        "dimension": "Trabajo en equipo",
        "type": "likert_4",
        "text": "Mi líder inmediato dirige eficazmente el trabajo en equipo.",
    },
    {
        "id": "c_te_2",
        "dimension": "Trabajo en equipo",
        "type": "likert_4",
        "text": "En mi departamento trabajamos juntos para cumplir los objetivos de la institución.",
    },
    {
        "id": "c_te_3",
        "dimension": "Trabajo en equipo",
        "type": "likert_4",
        "text": "En mi ausencia hay flexibilidad para que otros asuman mis tareas.",
    },
    {
        "id": "c_te_area",
        "dimension": "Trabajo en equipo",
        "type": "area_select",
        "text": "¿Con qué área consideras que se debe de reforzar el trabajo en equipo?",
    },
    # 2. Comunicación (5 closed + 1 area_select)
    {
        "id": "c_com_1",
        "dimension": "Comunicación",
        "type": "likert_4",
        "text": "Mi líder inmediato es accesible y es fácil hablar con él.",
    },
    {
        "id": "c_com_2",
        "dimension": "Comunicación",
        "type": "likert_4",
        "text": "Mi líder inmediato nos comunica claramente las expectativas y necesidades que tiene el departamento.",
    },
    {
        "id": "c_com_3",
        "dimension": "Comunicación",
        "type": "likert_4",
        "text": "En mi equipo tenemos una adecuada comunicación con las otras áreas de la institución.",
    },
    {
        "id": "c_com_4",
        "dimension": "Comunicación",
        "type": "likert_4",
        "text": "La comunicación interna dentro de mi área de trabajo funciona correctamente.",
    },
    {
        "id": "c_com_5",
        "dimension": "Comunicación",
        "type": "likert_4",
        "text": "Recibo retroalimentación clara por parte de mi líder acerca del trabajo realizado.",
    },
    {
        "id": "c_com_area",
        "dimension": "Comunicación",
        "type": "area_select",
        "text": "¿Con qué área consideras que se debe de reforzar la COMUNICACIÓN en tu área?",
    },
    # 3. Visión estratégica (7 likert + 1 binary_si_no + 1 open_text)
    {
        "id": "c_ve_1",
        "dimension": "Visión estratégica",
        "type": "likert_4",
        "text": "La dirección establece objetivos claros y da soporte para alcanzarlos.",
    },
    {
        "id": "c_ve_2",
        "dimension": "Visión estratégica",
        "type": "likert_4",
        "text": "Mi líder inmediato me permite involucrarme en la revisión de resultados anual de mi área.",
    },
    {
        "id": "c_ve_3",
        "dimension": "Visión estratégica",
        "type": "likert_4",
        "text": "Mi líder inmediato me permite hacer propuestas en la planeación anual de mi área.",
    },
    {
        "id": "c_ve_4",
        "dimension": "Visión estratégica",
        "type": "likert_4",
        "text": "El proceso de planeación estratégica me permite visualizar la visión de la institución.",
    },
    {
        "id": "c_ve_5",
        "dimension": "Visión estratégica",
        "type": "likert_4",
        "text": "Conozco y entiendo los objetivos de desempeño de mi área o departamento.",
    },
    {
        "id": "c_ve_6",
        "dimension": "Visión estratégica",
        "type": "likert_4",
        "text": "Conozco las metas de la empresa en forma clara y oportuna.",
    },
    {
        "id": "c_ve_innov",
        "dimension": "Visión estratégica",
        "type": "binary_si_no",
        "text": "¿Detectas que ha habido cambios e innovación en Estrella Guía?",
        "options": ["Sí", "No"],
    },
    {
        "id": "c_ve_innov_cuales",
        "dimension": "Visión estratégica",
        "type": "open_text",
        "text": "¿Cuáles?",
    },
    {
        "id": "c_ve_7",
        "dimension": "Visión estratégica",
        "type": "likert_4",
        "text": "Se evalúa mi desempeño con base en los objetivos establecidos de mi puesto.",
    },
    # Clima laboral general (single_choice)
    {
        "id": "c_clima_satisfaccion",
        "dimension": "Clima laboral general",
        "type": "single_choice",
        "text": "Con el clima de trabajo que hay en mi área, me siento:",
        "options": ["Muy satisfecho", "Satisfecho", "Poco satisfecho", "Insatisfecho"],
    },
    # 4. Ambiente de trabajo (3 closed)
    {
        "id": "c_amb_1",
        "dimension": "Ambiente de trabajo",
        "type": "likert_4",
        "text": "Me agrada la relación que tengo con el resto de mis compañeros que forman parte de la institución.",
    },
    {
        "id": "c_amb_2",
        "dimension": "Ambiente de trabajo",
        "type": "likert_4",
        "text": "Interactúo o convivo con todos los compañeros que forman parte de la institución.",
    },
    {
        "id": "c_amb_3",
        "dimension": "Ambiente de trabajo",
        "type": "likert_4",
        "text": "Considero que tengo un trabajo estable dentro de la institución.",
    },
    # 5. Motivación y reconocimiento (4 closed)
    {
        "id": "c_mot_1",
        "dimension": "Motivación y reconocimiento",
        "type": "likert_4",
        "text": "Mi líder inmediato me reconoce por el trabajo bien hecho en mis funciones.",
    },
    {
        "id": "c_mot_2",
        "dimension": "Motivación y reconocimiento",
        "type": "likert_4",
        "text": "Me motiva realizar las actividades de mi puesto actual.",
    },
    {
        "id": "c_mot_3",
        "dimension": "Motivación y reconocimiento",
        "type": "likert_4",
        "text": "En general, las condiciones laborales (salario, horarios, vacaciones, beneficios sociales, etc.) son satisfactorias.",
    },
    {
        "id": "c_mot_4",
        "dimension": "Motivación y reconocimiento",
        "type": "likert_4",
        "text": "Me siento orgulloso de pertenecer a la institución.",
    },
    # 6. Capacitación y formación (3 closed + 1 open_text)
    {
        "id": "c_cap_1",
        "dimension": "Capacitación y formación",
        "type": "likert_4",
        "text": "La institución me apoya cuando requiero obtener nuevas habilidades y conocimientos para desempeñar mejor mi trabajo.",
    },
    {
        "id": "c_cap_2",
        "dimension": "Capacitación y formación",
        "type": "likert_4",
        "text": "Recibo formación para el desarrollo de mi trabajo.",
    },
    {
        "id": "c_cap_3",
        "dimension": "Capacitación y formación",
        "type": "likert_4",
        "text": "Al entrar a laborar a la institución, recibí una capacitación eficiente para realizar mis tareas.",
    },
    {
        "id": "c_cap_open",
        "dimension": "Capacitación y formación",
        "type": "open_text",
        "text": "¿Qué capacitación te gustaría que se te diera para desempeñar de mejor manera tu puesto?",
    },
    # 7. Liderazgo (5 closed)
    {
        "id": "c_lid_1",
        "dimension": "Liderazgo",
        "type": "likert_4",
        "text": "Puedo hablar libremente con mi líder cuando estoy en desacuerdo con él o ella.",
    },
    {
        "id": "c_lid_2",
        "dimension": "Liderazgo",
        "type": "likert_4",
        "text": "Cuando llego a cometer algún error, mi líder lo detecta oportunamente e informa de manera adecuada.",
    },
    {
        "id": "c_lid_3",
        "dimension": "Liderazgo",
        "type": "likert_4",
        "text": "Mi líder inmediato se comporta de manera equitativa con todos los empleados.",
    },
    {
        "id": "c_lid_4",
        "dimension": "Liderazgo",
        "type": "likert_4",
        "text": "Mi líder es competente para dirigir el trabajo del área.",
    },
    {
        "id": "c_lid_5",
        "dimension": "Liderazgo",
        "type": "likert_4",
        "text": "Mi líder inmediato es un ejemplo a seguir para sus colaboradores.",
    },
    # 8. Condiciones de trabajo (2 closed)
    {
        "id": "c_cond_1",
        "dimension": "Condiciones de trabajo",
        "type": "likert_4",
        "text": "La institución cuenta con políticas de seguridad e higiene.",
    },
    {
        "id": "c_cond_2",
        "dimension": "Condiciones de trabajo",
        "type": "likert_4",
        "text": "Las instalaciones de Estrella Guía se mantienen siempre limpias y agradables.",
    },
    # Generales (open_text)
    {
        "id": "c_generales_rec",
        "dimension": "Generales",
        "type": "open_text",
        "text": "Tres recomendaciones que nos puedes dar para mejorar como institución considerando algunos de los siguientes aspectos: trabajo en equipo, comunicación, visión estratégica, ambiente de trabajo, motivación y reconocimiento, capacitación y formación, liderazgo y condiciones de trabajo.",
    },
]

# 26 competencies x 3 items = 78 items from CUESTIONARIO 180 360 EG JUL2026.xlsx
_RAW_COMPETENCIES_360 = [
    ("Compromiso a Resultados", 1, "Se compromete con el cumplimiento de los objetivos y resultados de la organización.", "Me comprometo con el cumplimiento de los objetivos y resultados de la organización."),
    ("Compromiso a Resultados", 2, "Orienta sus acciones al logro de los resultados esperados.", "Oriento mis acciones al logro de los resultados esperados."),
    ("Compromiso a Resultados", 3, "Utiliza de manera responsable los recursos disponibles para cumplir con sus responsabilidades.", "Utilizo de manera responsable los recursos disponibles para cumplir con mis responsabilidades."),
    ("Enfoque a Resultados", 1, "Mantiene sus esfuerzos enfocados en alcanzar los objetivos establecidos.", "Mantengo mis esfuerzos enfocados en alcanzar los objetivos establecidos."),
    ("Enfoque a Resultados", 2, "Actúa con oportunidad para cumplir las metas y tiempos establecidos.", "Actúo con oportunidad para cumplir las metas y tiempos establecidos."),
    ("Enfoque a Resultados", 3, "Busca mejorar la forma en que realiza su trabajo para obtener mejores resultados.", "Busco mejorar la forma en que realizo mi trabajo para obtener mejores resultados."),
    ("Adaptación al cambio", 1, "Se adapta de manera positiva ante cambios en su trabajo.", "Me adapto de manera positiva ante cambios en mi trabajo."),
    ("Adaptación al cambio", 2, "Ajusta su forma de trabajar cuando las circunstancias lo requieren.", "Ajusto mi forma de trabajar cuando las circunstancias lo requieren."),
    ("Adaptación al cambio", 3, "Considera otros puntos de vista para responder mejor ante nuevas situaciones.", "Considero otros puntos de vista para responder mejor ante nuevas situaciones."),
    ("Trabajo en equipo", 1, "Colabora activamente con los demás para alcanzar objetivos en común.", "Colaboro activamente con los demás para alcanzar objetivos en común."),
    ("Trabajo en equipo", 2, "Cumple con la parte del trabajo que le corresponde dentro del equipo.", "Cumplo con la parte del trabajo que le corresponde dentro del equipo."),
    ("Trabajo en equipo", 3, "Escucha y respeta las ideas y aportaciones de los demás.", "Escucho y respeto las ideas y aportaciones de los demás."),
    ("Calidad en el trabajo", 1, "Realiza su trabajo cuidando la calidad de los resultados.", "Realizo mi trabajo cuidando la calidad de los resultados."),
    ("Calidad en el trabajo", 2, "Demuestra los conocimientos necesarios para realizar adecuadamente sus funciones.", "Demuestro los conocimientos necesarios para realizar adecuadamente mis funciones."),
    ("Calidad en el trabajo", 3, "Busca aprender y actualizar sus conocimientos para mejorar su trabajo.", "Busco aprender y actualizar mis conocimientos para mejorar mi trabajo."),
    ("Integridad", 1, "Actúa de manera congruente entre lo que dice y lo que hace.", "Actúo de manera congruente entre lo que dice y lo que hace."),
    ("Integridad", 2, "Se comporta de acuerdo con los valores, políticas y lineamientos de la organización.", "Me comporto de acuerdo con los valores, políticas y lineamientos de la organización."),
    ("Integridad", 3, "Mantiene relaciones de trabajo basadas en la honestidad y el respeto.", "Mantengo relaciones de trabajo basadas en la honestidad y el respeto."),
    ("Actitud de servicio", 1, "Escucha y busca comprender las necesidades de las personas a quienes brinda servicio.", "Escucho y busco comprender las necesidades de las personas a quienes brindo servicio."),
    ("Actitud de servicio", 2, "Atiende las solicitudes con disposición y buena actitud.", "Atiendo las solicitudes con disposición y buena actitud."),
    ("Actitud de servicio", 3, "Brinda respuestas o soluciones oportunas dentro de su ámbito de responsabilidad.", "Brindo respuestas o soluciones oportunas dentro de mi ámbito de responsabilidad."),
    ("Apertura y flexibilidad", 1, "Se adapta con facilidad a diferentes situaciones y formas de trabajo.", "Me adapto con facilidad a diferentes situaciones y formas de trabajo."),
    ("Apertura y flexibilidad", 2, "Escucha y considera puntos de vista diferentes al suyo.", "Escucho y considero puntos de vista diferentes al mío."),
    ("Apertura y flexibilidad", 3, "Modifica su forma de actuar cuando la situación lo requiere para lograr los objetivos.", "Modifico mi forma de actuar cuando la situación lo requiere para lograr los objetivos."),
    ("Capacidad de planificación y organización", 1, "Organiza sus actividades de acuerdo con las prioridades de su trabajo.", "Organizo mis actividades de acuerdo con las prioridades de mi trabajo."),
    ("Capacidad de planificación y organización", 2, "Establece tiempos y acciones para cumplir con sus responsabilidades.", "Establezco tiempos y acciones para cumplir con mis responsabilidades."),
    ("Capacidad de planificación y organización", 3, "Da seguimiento a sus actividades para asegurar su cumplimiento.", "Doy seguimiento a mis actividades para asegurar mi cumplimiento."),
    ("Colaboración", 1, "Mantiene una buena disposición para colaborar con otras personas y áreas.", "Mantengo una buena disposición para colaborar con otras personas y áreas."),
    ("Colaboración", 2, "Apoya a los demás cuando se requiere alcanzar un objetivo en común.", "Apoyo a los demás cuando se requiere alcanzar un objetivo en común."),
    ("Colaboración", 3, "Genera relaciones de trabajo basadas en el respeto y la confianza.", "Genero relaciones de trabajo basadas en el respeto y la confianza."),
    ("Comunicación", 1, "Expresa sus ideas de manera clara y comprensible.", "Expreso mis ideas de manera clara y comprensible."),
    ("Comunicación", 2, "Escucha con atención para comprender lo que otras personas le comunican.", "Escucho con atención para comprender lo que otras personas me comunican."),
    ("Comunicación", 3, "Comparte la información necesaria de manera clara y oportuna.", "Comparto la información necesaria de manera clara y oportuna."),
    ("Conciencia organizacional", 1, "Comprende cómo sus acciones y decisiones pueden impactar a otras personas o áreas de la organización.", "Comprendo cómo mis acciones y decisiones pueden impactar a otras personas o áreas de la organización."),
    ("Conciencia organizacional", 2, "Respeta los canales, normas y procedimientos establecidos en la organización.", "Respeto los canales, normas y procedimientos establecidos en la organización."),
    ("Conciencia organizacional", 3, "Identifica a las personas o áreas con las que debe coordinarse para realizar adecuadamente su trabajo.", "Identifico a las personas o áreas con las que debo coordinarme para realizar adecuadamente mi trabajo."),
    ("Habilidades mediáticas", 1, "Comunica sus ideas con claridad frente a diferentes personas o grupos.", "Comunico mis ideas con claridad frente a diferentes personas o grupos."),
    ("Habilidades mediáticas", 2, "Adapta su forma de comunicarse de acuerdo con la situación y las personas a quienes se dirige.", "Adapto mi forma de comunicarme de acuerdo con la situación y las personas a quienes me dirijo."),
    ("Habilidades mediáticas", 3, "Se expresa adecuadamente incluso ante situaciones difíciles o de presión.", "Me expreso adecuadamente incluso ante situaciones difíciles o de presión."),
    ("Habilidad analítica", 1, "Analiza la información disponible antes de llegar a una conclusión.", "Analizo la información disponible antes de llegar a una conclusión."),
    ("Habilidad analítica", 2, "Identifica información relevante para comprender problemas o situaciones de trabajo.", "Identifico información relevante para comprender problemas o situaciones de trabajo."),
    ("Habilidad analítica", 3, "Relaciona información y datos para tomar decisiones o proponer soluciones.", "Relaciono información y datos para tomar decisiones o proponer soluciones."),
    ("Iniciativa, autonomía y sencillez", 1, "Actúa oportunamente ante situaciones o problemas cotidianos sin esperar a que otros se lo indiquen.", "Actúo oportunamente ante situaciones o problemas cotidianos sin esperar a que otros me lo indiquen."),
    ("Iniciativa, autonomía y sencillez", 2, "Propone mejoras que pueden facilitar o hacer más eficiente el trabajo.", "Propongo mejoras que pueden facilitar o hacer más eficiente el trabajo."),
    ("Iniciativa, autonomía y sencillez", 3, "Busca soluciones prácticas y sencillas ante las dificultades que se presentan.", "Busco soluciones prácticas y sencillas ante las dificultades que se presentan."),
    ("Innovación y agilidad digital", 1, "Muestra disposición para utilizar nuevas herramientas o tecnologías en su trabajo.", "Muestro disposición para utilizar nuevas herramientas o tecnologías en mi trabajo."),
    ("Innovación y agilidad digital", 2, "Propone o aplica nuevas formas de hacer las cosas para mejorar los resultados.", "Propongo o aplico nuevas formas de hacer las cosas para mejorar los resultados."),
    ("Innovación y agilidad digital", 3, "Utiliza herramientas digitales para facilitar o hacer más eficiente su trabajo.", "Utilizo herramientas digitales para facilitar o hacer más eficiente mi trabajo."),
    ("Innovación del conocimiento", 1, "Busca aprender y mantenerse actualizado en temas relacionados con su trabajo.", "Busco aprender y mantenerse actualizado en temas relacionados con mi trabajo."),
    ("Innovación del conocimiento", 2, "Aplica nuevos conocimientos para mejorar la forma en que realiza sus actividades.", "Aplico nuevos conocimientos para mejorar la forma en que realiza mis actividades."),
    ("Innovación del conocimiento", 3, "Comparte ideas o conocimientos que pueden contribuir a mejorar el trabajo.", "Comparto ideas o conocimientos que pueden contribuir a mejorar el trabajo."),
    ("Negociación", 1, "Escucha y considera las necesidades de las partes involucradas antes de llegar a un acuerdo.", "Escucho y considero las necesidades de las partes involucradas antes de llegar a un acuerdo."),
    ("Negociación", 2, "Expone sus argumentos de manera clara, respetuosa y basada en información.", "Expongo mis argumentos de manera clara, respetuosa y basada en información."),
    ("Negociación", 3, "Busca acuerdos que consideren tanto los objetivos de la organización como las necesidades de las personas involucradas.", "Busco acuerdos que consideren tanto los objetivos de la organización como las necesidades de las personas involucradas."),
    ("Pensamiento estratégico", 1, "Considera cómo los cambios del entorno pueden afectar su trabajo o a la organización.", "Considero cómo los cambios del entorno pueden afectar mi trabajo o a la organización."),
    ("Pensamiento estratégico", 2, "Identifica oportunidades que pueden generar mejoras o beneficios para la organización.", "Identifico oportunidades que pueden generar mejoras o beneficios para la organización."),
    ("Pensamiento estratégico", 3, "Considera las posibles consecuencias de sus decisiones antes de actuar.", "Considero las posibles consecuencias de mis decisiones antes de actuar."),
    ("Perseverancia", 1, "Mantiene el esfuerzo para alcanzar sus objetivos aun cuando se presentan dificultades.", "Mantengo el esfuerzo para alcanzar mis objetivos aun cuando se presentan dificultades."),
    ("Perseverancia", 2, "Busca alternativas cuando encuentra obstáculos para cumplir una meta.", "Busco alternativas cuando encuentro obstáculos para cumplir una meta."),
    ("Perseverancia", 3, "Mantiene una actitud constante ante situaciones difíciles sin abandonar fácilmente sus objetivos.", "Mantengo una actitud constante ante situaciones difíciles sin abandonar fácilmente mis objetivos."),
    ("Planeación y seguimiento", 1, "Define prioridades para cumplir con sus actividades y objetivos.", "Defino prioridades para cumplir con mis actividades y objetivos."),
    ("Planeación y seguimiento", 2, "Organiza sus actividades considerando acciones y tiempos necesarios.", "Organizo mis actividades considerando acciones y tiempos necesarios."),
    ("Planeación y seguimiento", 3, "Da seguimiento al avance de sus tareas y realiza ajustes cuando es necesario.", "Doy seguimiento al avance de mis tareas y realizo ajustes cuando es necesario."),
    ("Solución de problemas", 1, "Identifica las causas de los problemas antes de proponer una solución.", "Identifico las causas de los problemas antes de proponer una solución."),
    ("Solución de problemas", 2, "Analiza distintas alternativas para elegir una solución adecuada.", "Analizo distintas alternativas para elegir una solución adecuada."),
    ("Solución de problemas", 3, "Utiliza la información disponible para resolver problemas de manera efectiva.", "Utilizo la información disponible para resolver problemas de manera efectiva."),
    ("Inteligencia emocional", 1, "Mantiene el control de sus reacciones ante situaciones difíciles o de presión.", "Mantengo el control de mis reacciones ante situaciones difíciles o de presión."),
    ("Inteligencia emocional", 2, "Mantiene un desempeño adecuado aun cuando enfrenta situaciones exigentes o cambiantes.", "Mantengo un desempeño adecuado aun cuando enfrento situaciones exigentes o cambiantes."),
    ("Inteligencia emocional", 3, "Considera la perspectiva de otras personas al responder ante situaciones laborales.", "Considero la perspectiva de otras personas al responder ante situaciones laborales."),
    ("Liderazgo", 1, "Escucha y comprende las necesidades de las personas con las que trabaja.", "Escucho y comprendo las necesidades de las personas con las que trabajo."),
    ("Liderazgo", 2, "Brinda apoyo y orientación cuando las personas de su equipo lo requieren.", "Brindo apoyo y orientación cuando las personas de mi equipo lo requieren."),
    ("Liderazgo", 3, "Promueve la búsqueda de soluciones oportunas ante las necesidades del equipo.", "Promuevo la búsqueda de soluciones oportunas ante las necesidades del equipo."),
    ("Desarrollo de colaboradores", 1, "Comparte conocimientos y experiencias que ayudan al desarrollo de otras personas.", "Comparto conocimientos y experiencias que ayudan al desarrollo de otras personas."),
    ("Desarrollo de colaboradores", 2, "Brinda retroalimentación que ayuda a identificar fortalezas y oportunidades de mejora.", "Brindo retroalimentación que ayuda a identificar fortalezas y oportunidades de mejora."),
    ("Desarrollo de colaboradores", 3, "Promueve oportunidades de aprendizaje y desarrollo para las personas con las que trabaja.", "Promuevo oportunidades de aprendizaje y desarrollo para las personas con las que trabajo."),
    ("Visión estratégica", 1, "Comprende cómo su trabajo contribuye a los objetivos generales de la organización.", "Comprendo cómo mi trabajo contribuye a los objetivos generales de la organización."),
    ("Visión estratégica", 2, "Considera el impacto que sus decisiones pueden tener en otras áreas o en la organización.", "Considero el impacto que mis decisiones pueden tener en otras áreas o en la organización."),
    ("Visión estratégica", 3, "Identifica oportunidades de mejora considerando las necesidades y objetivos de la organización.", "Identifico oportunidades de mejora considerando las necesidades y objetivos de la organización."),
]

COMPETENCIES_360_DIMENSIONS = list(dict.fromkeys(row[0] for row in _RAW_COMPETENCIES_360))

COMPETENCIES_360_QUESTIONS = [
    {
        "id": f"comp_{idx + 1}",
        "dimension": comp,
        "item_number": num,
        "type": "scale_5",
        "text": third,
        "text_third_person": third,
        "text_first_person": first,
    }
    for idx, (comp, num, third, first) in enumerate(_RAW_COMPETENCIES_360)
] + [
    {
        "id": "areas_fuertes",
        "dimension": "Comentarios cualitativos",
        "type": "open_text",
        "text": "Áreas fuertes / Fortalezas observadas",
        "text_third_person": "¿Cuáles consideras que son las principales fortalezas o áreas fuertes de la persona evaluada?",
        "text_first_person": "¿Cuáles consideras que son tus principales fortalezas o áreas fuertes?",
    },
    {
        "id": "areas_oportunidad",
        "dimension": "Comentarios cualitativos",
        "type": "open_text",
        "text": "Áreas de oportunidad / Aspectos a desarrollar",
        "text_third_person": "¿Qué áreas de oportunidad o aspectos recomiendas desarrollar en la persona evaluada?",
        "text_first_person": "¿Qué áreas de oportunidad o aspectos consideras prioritarios para tu desarrollo?",
    },
    {
        "id": "otros_comentarios",
        "dimension": "Comentarios cualitativos",
        "type": "open_text",
        "text": "Otros comentarios o recomendaciones",
        "text_third_person": "Otros comentarios o recomendaciones adicionales para la persona evaluada.",
        "text_first_person": "Otros comentarios o reflexiones adicionales sobre tu desempeño.",
    },
]

SCALE_CONFIG_360 = {
    "type": "scale_5",
    "min": 1,
    "max": 5,
    "roles": ["auto", "jefe", "par", "colaborador"],
    "labels": {
        "1": "Nunca",
        "2": "Rara vez",
        "3": "A veces",
        "4": "Casi siempre",
        "5": "Siempre",
    },
}

SCALE_CONFIG_180 = {
    "type": "scale_5",
    "min": 1,
    "max": 5,
    "roles": ["auto", "jefe"],
    "labels": {
        "1": "Nunca",
        "2": "Rara vez",
        "3": "A veces",
        "4": "Casi siempre",
        "5": "Siempre",
    },
}

REPORT_CONFIG_360 = {
    "strength_threshold": 4.0,
    "development_min": 3.5,
    "gap_threshold": 0.5,
    "show_radar": True,
    "show_gap_analysis": True,
    "show_heatmap": True,
}
