# LICENSE-AUDIT.md — AxevLab3

Auditoria de licenças para o projecto AxevLab3 — Virtual Microscope Android.

**Destino declarado:** uso individual e educativo.  
**Distribuição pública:** NÃO efectuada sem verificação prévia dos direitos de cada componente.

---

## 1. Código-fonte da aplicação

### Repositório original
- **Fonte:** `ia7mad/Virtual-Microscope` (GitHub)
- **Licença formal encontrada:** Verificar no repositório original — no momento da auditoria não foi encontrado ficheiro `LICENSE` no repositório original `ia7mad/Virtual-Microscope`
- **Acção:** Para qualquer distribuição pública, contactar o autor original (`ia7mad`) e confirmar os termos de licença

### Fork actual
- **Repositório:** `Aurelhopedro/Axevlab3`
- **Uso:** Fork pessoal para uso educativo individual
- **Restrição:** Não preparado para publicação comercial ou distribuição pública

---

## 2. Imagens microscópicas — Assets principais

### assets/blood_smear.jpg / .png
- **Conteúdo:** Esfregaço de sangue normal
- **Fonte:** Documentada em PROJECT.md do repositório
- **Licença:** Verificar SOURCES.md no repositório original
- **Uso educativo:** Permitido sob Fair Use educativo em uso individual

### assets/malaria_smear.jpg / .png
- **Conteúdo:** Esfregaço com infecção por Malária (Plasmodium)
- **Fonte:** Documentada em PROJECT.md
- **Notas:** Imagem de microscopismo médico — verificar atribuição individual

### assets/onion_mitosis.jpg / .png
- **Conteúdo:** Células de raiz de cebola — mitose
- **Fonte:** Fotografia microscópica de arquivo educativo
- **Notas:** Tipo de imagem amplamente disponível para uso educativo

### assets/gram_stain.jpg / .png
- **Conteúdo:** Bactérias — coloração de Gram
- **Fonte:** Documentada em PROJECT.md

### assets/urine_crystals.jpg / .png
- **Conteúdo:** Cristais urinários
- **Fonte:** Documentada em PROJECT.md

### assets/histopathology.jpg / .png
- **Conteúdo:** Secção histopatológica
- **Fonte:** Documentada em PROJECT.md

### assets/stool.jpg / .png
- **Conteúdo:** Exame de fezes
- **Fonte:** Documentada em PROJECT.md

### assets/semen.jpg / .png
- **Conteúdo:** Análise seminal
- **Fonte:** Documentada em PROJECT.md

---

## 3. Casos adicionais — assets/cases/

### assets/cases/blood_schistocytes.jpg / .png
- **Conteúdo:** Esquizócitos no sangue

### assets/cases/blood_sickle_cell.jpg / .png
- **Conteúdo:** Drepanocitose (células falciformes)

### assets/cases/urine_calcium_oxalate.jpg / .png
- **Conteúdo:** Oxalato de cálcio na urina

### assets/cases/urine_yeast.jpg / .png
- **Conteúdo:** Leveduras na urina

**Para todos os casos adicionais:** Verificar atribuições individuais no SOURCES.md do repositório original.

---

## 4. Dependências de software

### Capacitor (Ionic)
- **Versão:** 6.2.0
- **Licença:** MIT License
- **URL:** https://github.com/ionic-team/capacitor/blob/main/LICENSE
- **Uso:** Permitido em aplicações comerciais e pessoais

### @capacitor/android
- **Versão:** 6.2.0
- **Licença:** MIT License
- **Uso:** Permitido

### @capacitor/core
- **Versão:** 6.2.0
- **Licença:** MIT License
- **Uso:** Permitido

### @capacitor/cli
- **Versão:** 6.2.0
- **Licença:** MIT License
- **Uso:** Permitido

---

## 5. Fontes tipográficas

### Inter
- **Autor:** Rasmus Andersson
- **Licença:** SIL Open Font License 1.1
- **URL:** https://github.com/rsms/inter/blob/master/LICENSE.txt
- **Uso:** Permitido em aplicações, incluindo distribuição

### Tajawal
- **Autores:** Khajah Mohiuddin / Google Fonts
- **Licença:** SIL Open Font License 1.1
- **URL:** https://github.com/googlefonts/tajawal/blob/main/OFL.txt
- **Uso:** Permitido em aplicações, incluindo distribuição
- **Nota na versão Android:** A fonte é carregada via `local()` — se não estiver instalada no dispositivo, o sistema usa fallback. Não é necessário incluir o ficheiro de fonte no APK para uso offline básico.

---

## 6. Atribuições a preservar

Preservar integralmente os seguintes elementos do projecto original:

- `PROJECT.md` — documentação técnica com atribuições
- `README.md` — documentação com créditos
- `MEDIA-REPAIR-AUDIT.md` — auditoria de media existente
- Créditos em código (comentários com autores e fontes)
- Qualquer ficheiro `SOURCES.md` ou `CREDITS.md` presente

---

## 7. Acções obrigatórias antes de qualquer distribuição pública

- [ ] Confirmar licença do repositório original `ia7mad/Virtual-Microscope`
- [ ] Verificar licença individual de cada imagem em SOURCES.md
- [ ] Obter permissão do autor original para redistribuição em APK
- [ ] Verificar se materiais CC BY-SA requerem partilha com mesma licença
- [ ] Verificar se materiais CC BY requerem atribuição explícita na UI
- [ ] Consultar jurista se necessário para uso fora do âmbito educativo pessoal

---

## 8. Declaração de uso actual

Este projecto destina-se exclusivamente a:
- Uso educativo pessoal individual
- Aprendizagem de microscopismo em laboratório virtual
- Uso não comercial

**Não está preparado para publicação em lojas de aplicações (Google Play) sem verificação jurídica prévia de todos os componentes.**
