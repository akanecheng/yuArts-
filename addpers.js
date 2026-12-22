import {
    collection,
    addDoc,
    getDocs,
    deleteDoc,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

import { db } from "./firebase-config.js";

console.log("🔥 ADDPERS.JS iniciado");

let base64ImageComprimida = "";
let personagensExistentes = [];
let personagemEditandoId = null;
let personagensCompletos = [];

document.addEventListener("DOMContentLoaded", async () => {

    // =====================================
    // MENU
    // =====================================

    const menuToggle = document.getElementById("menuToggle");
    const navDrawer = document.getElementById("navDrawer");

    if (menuToggle && navDrawer) {
        menuToggle.addEventListener("click", () => {
            navDrawer.classList.toggle("open");
        });
    }


    // =====================================
    // CAMPOS DO FORMULÁRIO
    // =====================================

    const inputName = document.getElementById("char-name");
    const inputAge = document.getElementById("char-age");
    const inputGender = document.getElementById("char-gender");
    const inputOccupation = document.getElementById("char-occupation");

    const inputSummary = document.getElementById("char-summary");
    const inputPersonality = document.getElementById("char-personality");
    const inputBio = document.getElementById("char-bio");
    const inputCuriosities = document.getElementById("char-curiosities");

    const inputFile = document.getElementById("char-image-file");
    const inputColor = document.getElementById("char-card-color");

    // Tema da ficha
    const inputTheme = document.getElementById("char-sheet-theme");

    // Prévia da ficha
    const sheetPreview = document.getElementById("sheet-preview");

    const form = document.getElementById("char-form");
    const relationsContainer = document.getElementById("relations-container");
    const btnAddRelation = document.getElementById("btn-add-relation");

    if (!form) {
        console.error("Formulário #char-form não encontrado.");
        return;
    }


    // =====================================
    // ELEMENTOS DA PRÉVIA
    // =====================================

    const pvGalleryImg = document.getElementById("pv-gallery-img");
    const pvGalleryName = document.getElementById("pv-gallery-name");
    const pvNoImage = document.getElementById("pv-no-image");

    const pvSheetImg = document.getElementById("pv-sheet-img");
    const pvSheetName = document.getElementById("pv-sheet-name");
    const pvSheetNoImage = document.getElementById("pv-sheet-no-image");

    const pvSheetStats = document.getElementById("pv-sheet-stats");

    const pvSummary = document.getElementById("pv-summary");
    const pvPersonality = document.getElementById("pv-personality");
    const pvBio = document.getElementById("pv-bio");
    const pvCuriosities = document.getElementById("pv-curiosities");

    const summarySection = document.getElementById("preview-summary-section");
    const personalitySection = document.getElementById("preview-personality-section");
    const historySection = document.getElementById("preview-history-section");
    const curiositiesSection = document.getElementById("preview-curiosities-section");

    const relationsSection = document.getElementById("preview-relations-section");
    const pvRelationsList = document.getElementById("pv-relations-list");


    // =====================================
    // FUNÇÃO DE SEGURANÇA
    // =====================================

    function escaparHTML(texto) {
        return String(texto ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }


    // =====================================
    // CARREGAR NOMES DOS PERSONAGENS
    // =====================================

    async function carregarPersonagens() {
        try {
            const snapshot = await getDocs(
                collection(db, "personagens")
            );

            personagensExistentes = [];

            snapshot.forEach(documento => {
                const personagem = documento.data();

                if (personagem.nome) {
                    personagensExistentes.push(personagem.nome);
                }
            });

            personagensExistentes.sort((a, b) =>
                a.localeCompare(b, "pt-BR")
            );

            console.log("Personagens encontrados:", personagensExistentes);

        } catch (erro) {
            console.error("Erro ao carregar nomes:", erro);
        }
    }


    // =====================================
    // RELAÇÕES ENTRE PERSONAGENS
    // =====================================

    function criarLinhaVinculo(relacao = {}) {
        if (!relationsContainer) return;

        const row = document.createElement("div");
        row.className = "relation-row";

        let options = `
            <option value="">Personagem</option>
        `;

        personagensExistentes.forEach(nome => {
            options += `
                <option value="${escaparHTML(nome)}">
                    ${escaparHTML(nome)}
                </option>
            `;
        });

        row.innerHTML = `
            <select class="rel-target">
                ${options}
            </select>

            <input
                type="text"
                class="rel-type"
                placeholder="Tipo de vínculo"
            >

            <button
                type="button"
                class="btn-remove-relation"
                title="Remover"
            >
                <i class="fa-solid fa-xmark"></i>
            </button>
        `;

        const selectAlvo = row.querySelector(".rel-target");
        const inputTipo = row.querySelector(".rel-type");
        const btnRemover = row.querySelector(".btn-remove-relation");

        if (relacao.alvo) {
            selectAlvo.value = relacao.alvo;
        }

        if (relacao.tipo) {
            inputTipo.value = relacao.tipo;
        }

        selectAlvo.addEventListener("change", atualizarPreview);
        inputTipo.addEventListener("input", atualizarPreview);

        btnRemover.addEventListener("click", () => {
            row.remove();
            atualizarPreview();
        });

        relationsContainer.appendChild(row);
    }

    if (btnAddRelation) {
        btnAddRelation.addEventListener("click", () => {
            criarLinhaVinculo();
        });
    }


    // =====================================
    // ATUALIZAR SEÇÕES DA PRÉVIA
    // =====================================

    function atualizarSecao(section, elemento, valor) {
        if (!section || !elemento) return;

        if (valor) {
            section.style.display = "block";
            elemento.textContent = valor;
        } else {
            section.style.display = "none";
            elemento.textContent = "";
        }
    }


    // =====================================
    // PRÉVIA DAS RELAÇÕES
    // =====================================

    function atualizarRelacoes() {
        if (!relationsSection || !pvRelationsList) return;

        const rows = document.querySelectorAll(".relation-row");
        const relacoes = [];

        rows.forEach(row => {
            const alvo = row.querySelector(".rel-target")?.value || "";
            const tipo = row.querySelector(".rel-type")?.value.trim() || "";

            if (alvo) {
                relacoes.push({
                    alvo,
                    tipo: tipo || "Vínculo"
                });
            }
        });

        if (relacoes.length === 0) {
            relationsSection.style.display = "none";
            pvRelationsList.innerHTML = "";
            return;
        }

        relationsSection.style.display = "block";

        pvRelationsList.innerHTML = relacoes.map(relacao => `
            <div class="preview-relation">
                <strong>${escaparHTML(relacao.tipo)}</strong>
                — ${escaparHTML(relacao.alvo)}
            </div>
        `).join("");
    }


    // =====================================
    // ATUALIZAR PRÉVIA COMPLETA
    // =====================================

    function atualizarPreview() {
        const nome = inputName?.value.trim() || "";
        const idade = inputAge?.value.trim() || "";
        const genero = inputGender?.value.trim() || "";
        const ocupacao = inputOccupation?.value.trim() || "";

        const resumo = inputSummary?.value.trim() || "";
        const personalidade = inputPersonality?.value.trim() || "";
        const historia = inputBio?.value.trim() || "";
        const curiosidades = inputCuriosities?.value.trim() || "";

        if (pvGalleryName) {
            pvGalleryName.textContent = nome || "Nome";
        }

        if (pvSheetName) {
            pvSheetName.textContent = nome || "Nome";
        }

        if (pvSheetStats) {
            pvSheetStats.innerHTML = "";

            if (idade) {
                pvSheetStats.innerHTML += `
                    <span class="sheet-stat">
                        Idade: ${escaparHTML(idade)}
                    </span>
                `;
            }

            if (genero) {
                pvSheetStats.innerHTML += `
                    <span class="sheet-stat">
                        ${escaparHTML(genero)}
                    </span>
                `;
            }

            if (ocupacao) {
                pvSheetStats.innerHTML += `
                    <span class="sheet-stat">
                        ${escaparHTML(ocupacao)}
                    </span>
                `;
            }
        }

        atualizarSecao(summarySection, pvSummary, resumo);
        atualizarSecao(personalitySection, pvPersonality, personalidade);
        atualizarSecao(historySection, pvBio, historia);
        atualizarSecao(curiositiesSection, pvCuriosities, curiosidades);

        // Atualiza o tema visual da prévia
        const temaSelecionado = inputTheme?.value || "floresta";

        if (sheetPreview) {
            sheetPreview.dataset.theme = temaSelecionado;
        }

        // Atualiza a cor do card
        const cor = inputColor?.value || "#3A0B17";
        const galleryPreview = document.querySelector(".gallery-preview");

        if (galleryPreview) {
            galleryPreview.style.backgroundColor = cor;
        }

        atualizarRelacoes();
    }
    
        // =====================================
    // PRÉVIA DA IMAGEM
    // =====================================

    function mostrarImagemPreview(imagem) {
        if (!imagem) return;

        if (pvGalleryImg) {
            pvGalleryImg.src = imagem;
            pvGalleryImg.style.display = "block";
        }

        if (pvNoImage) {
            pvNoImage.style.display = "none";
        }

        if (pvSheetImg) {
            pvSheetImg.src = imagem;
            pvSheetImg.style.display = "block";
        }

        if (pvSheetNoImage) {
            pvSheetNoImage.style.display = "none";
        }
    }


    // =====================================
    // SELEÇÃO E COMPRESSÃO DA IMAGEM
    // =====================================

    if (inputFile) {
        inputFile.addEventListener("change", event => {
            const file = event.target.files?.[0];

            if (!file) return;

            if (!file.type.startsWith("image/")) {
                alert("Selecione um arquivo de imagem.");
                inputFile.value = "";
                return;
            }

            const reader = new FileReader();

            reader.readAsDataURL(file);

            reader.onload = evento => {
                const img = new Image();

                img.src = evento.target.result;

                img.onload = () => {
                    const canvas = document.createElement("canvas");
                    const MAX_WIDTH = 500;

                    let width = img.width;
                    let height = img.height;

                    if (width > MAX_WIDTH) {
                        const escala = MAX_WIDTH / width;
                        width = MAX_WIDTH;
                        height = height * escala;
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext("2d");

                    ctx.drawImage(img, 0, 0, width, height);

                    base64ImageComprimida = canvas.toDataURL(
                        "image/jpeg",
                        0.70
                    );

                    mostrarImagemPreview(base64ImageComprimida);

                    const sizeKB = Math.round(
                        (base64ImageComprimida.length * 0.75) / 1024
                    );

                    const sizeInfo = document.getElementById("file-size-info");

                    if (sizeInfo) {
                        sizeInfo.textContent =
                            `Imagem compactada: aproximadamente ${sizeKB} KB`;
                    }
                };

                img.onerror = () => {
                    alert("Não foi possível carregar essa imagem.");
                };
            };

            reader.onerror = () => {
                alert("Não foi possível ler o arquivo selecionado.");
            };
        });
    }


    // =====================================
    // CAMPOS → PRÉVIA
    // =====================================

    [
        inputName,
        inputAge,
        inputGender,
        inputOccupation,
        inputSummary,
        inputPersonality,
        inputBio,
        inputCuriosities,
        inputColor,
        inputTheme
    ].filter(Boolean).forEach(campo => {
        campo.addEventListener("input", atualizarPreview);
        campo.addEventListener("change", atualizarPreview);
    });


    // =====================================
    // MOSTRAR VALOR DA COR
    // =====================================

    if (inputColor) {
        inputColor.addEventListener("input", () => {
            const colorValue = document.getElementById("color-value");

            if (colorValue) {
                colorValue.textContent = inputColor.value.toUpperCase();
            }
        });
    }


    // =====================================
    // COLETAR RELAÇÕES
    // =====================================

    function coletarRelacoes() {
        const relacoes = [];

        document.querySelectorAll(".relation-row").forEach(row => {
            const alvo = row.querySelector(".rel-target")?.value || "";
            const tipo = row.querySelector(".rel-type")?.value.trim() || "";

            if (alvo) {
                relacoes.push({
                    alvo,
                    tipo: tipo || "Vínculo"
                });
            }
        });

        return relacoes;
    }


    // =====================================
    // LIMPAR FORMULÁRIO
    // =====================================

    function limparFormulario() {
        form.reset();

        personagemEditandoId = null;
        base64ImageComprimida = "";

        if (inputTheme) {
            inputTheme.value = "floresta";
        }

        if (inputColor) {
            inputColor.value = "#3A0B17";
        }

        if (relationsContainer) {
            relationsContainer.innerHTML = "";
        }

        if (pvGalleryImg) {
            pvGalleryImg.src = "";
            pvGalleryImg.style.display = "none";
        }

        if (pvSheetImg) {
            pvSheetImg.src = "";
            pvSheetImg.style.display = "none";
        }

        if (pvNoImage) {
            pvNoImage.style.display = "block";
        }

        if (pvSheetNoImage) {
            pvSheetNoImage.style.display = "block";
        }

        const sizeInfo = document.getElementById("file-size-info");

        if (sizeInfo) {
            sizeInfo.textContent = "";
        }

        const colorValue = document.getElementById("color-value");

        if (colorValue) {
            colorValue.textContent = inputColor?.value.toUpperCase() || "#3A0B17";
        }

        const submitButton = form.querySelector('[type="submit"]');

        if (submitButton) {
            submitButton.textContent = "Salvar personagem";
        }

        atualizarPreview();
    }


    // =====================================
    // SALVAR PERSONAGEM
    // =====================================

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const nome = inputName?.value.trim() || "";

        if (!nome) {
            alert("Informe o nome do personagem.");
            inputName?.focus();
            return;
        }

        const personagem = {
            nome,
            idade: inputAge?.value.trim() || "",
            genero: inputGender?.value.trim() || "",
            ocupacao: inputOccupation?.value.trim() || "",

            resumo: inputSummary?.value.trim() || "",
            personalidade: inputPersonality?.value.trim() || "",
            historia: inputBio?.value.trim() || "",
            curiosidades: inputCuriosities?.value.trim() || "",

            corCard: inputColor?.value || "#3A0B17",

            // Tema visual individual da ficha
            temaFicha: inputTheme?.value || "floresta",

            relacoes: coletarRelacoes(),

            atualizadoEm: new Date().toISOString()
        };

        if (base64ImageComprimida) {
            personagem.imagemBase64 = base64ImageComprimida;
        }

        const submitButton = form.querySelector('[type="submit"]');

        try {
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Salvando...";
            }

            if (personagemEditandoId) {
                await updateDoc(
                    doc(db, "personagens", personagemEditandoId),
                    personagem
                );

                alert("Personagem atualizado com sucesso!");

            } else {
                personagem.criadoEm = new Date().toISOString();

                const docRef = await addDoc(
                    collection(db, "personagens"),
                    personagem
                );

                console.log("Personagem criado:", docRef.id);

                alert("Personagem cadastrado com sucesso!");
            }

            limparFormulario();
            await carregarPersonagens();
            await carregarListaPersonagens();

        } catch (erro) {
            console.error("Erro ao salvar personagem:", erro);
            alert("Não foi possível salvar o personagem. Confira o console.");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = personagemEditandoId
                    ? "Salvar alterações"
                    : "Salvar personagem";
            }
        }
    });
    
    
        // =====================================
    // CARREGAR LISTA DE PERSONAGENS
    // =====================================

    async function carregarListaPersonagens() {
        const lista = document.getElementById("characters-list");
        if (!lista) return;

        try {
            lista.innerHTML = "<p>Carregando personagens...</p>";

            const snapshot = await getDocs(
                collection(db, "personagens")
            );

            personagensCompletos = [];

            snapshot.forEach(documento => {
                personagensCompletos.push({
                    id: documento.id,
                    ...documento.data()
                });
            });

            if (personagensCompletos.length === 0) {
                lista.innerHTML = "<p>Nenhum personagem cadastrado.</p>";
                return;
            }

            lista.innerHTML = personagensCompletos.map(personagem => {
                const nome = escaparHTML(personagem.nome || "Sem nome");
                const imagem = personagem.imagemBase64 || "";

                return `
                    <div class="character-item" data-id="${personagem.id}">
                        ${
                            imagem
                                ? `<img src="${imagem}" alt="${nome}">`
                                : ""
                        }

                        <div class="character-item-info">
                            <h3>${nome}</h3>
                        </div>

                        <div class="character-item-actions">
                            <button
                                type="button"
                                class="btn-editar"
                                data-id="${personagem.id}"
                            >
                                Editar
                            </button>

                            <button
                                type="button"
                                class="btn-excluir"
                                data-id="${personagem.id}"
                            >
                                Excluir
                            </button>
                        </div>
                    </div>
                `;
            }).join("");

            lista.querySelectorAll(".btn-editar").forEach(botao => {
                botao.addEventListener("click", () => {
                    editarPersonagem(botao.dataset.id);
                });
            });

            lista.querySelectorAll(".btn-excluir").forEach(botao => {
                botao.addEventListener("click", () => {
                    excluirPersonagem(botao.dataset.id);
                });
            });

        } catch (erro) {
            console.error("Erro ao carregar lista:", erro);
            lista.innerHTML = "<p>Erro ao carregar personagens.</p>";
        }
    }


    // =====================================
    // EDITAR PERSONAGEM
    // =====================================

    async function editarPersonagem(id) {
        try {
            const personagem = personagensCompletos.find(
                item => item.id === id
            );

            if (!personagem) {
                alert("Personagem não encontrado.");
                return;
            }

            personagemEditandoId = id;
            base64ImageComprimida = personagem.imagemBase64 || "";

            inputName.value = personagem.nome || "";
            inputAge.value = personagem.idade || "";
            inputGender.value = personagem.genero || "";
            inputOccupation.value = personagem.ocupacao || "";

            inputSummary.value = personagem.resumo || "";
            inputPersonality.value = personagem.personalidade || "";
            inputBio.value = personagem.historia || "";
            inputCuriosities.value = personagem.curiosidades || "";

            if (inputColor) {
                inputColor.value = personagem.corCard || "#3A0B17";
            }

            // Personagens antigos, sem temaFicha, recebem Floresta.
            if (inputTheme) {
                const temasPermitidos = [
                    "floresta",
                    "fadas",
                    "sombrio",
                    "celestial"
                ];

                inputTheme.value = temasPermitidos.includes(personagem.temaFicha)
                    ? personagem.temaFicha
                    : "floresta";
            }

            if (personagem.imagemBase64) {
                mostrarImagemPreview(personagem.imagemBase64);
            }

            if (relationsContainer) {
                relationsContainer.innerHTML = "";

                if (Array.isArray(personagem.relacoes)) {
                    personagem.relacoes.forEach(relacao => {
                        criarLinhaVinculo(relacao);
                    });
                }
            }

            const colorValue = document.getElementById("color-value");

            if (colorValue && inputColor) {
                colorValue.textContent = inputColor.value.toUpperCase();
            }

            const submitButton = form.querySelector('[type="submit"]');

            if (submitButton) {
                submitButton.textContent = "Salvar alterações";
            }

            atualizarPreview();

            form.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (erro) {
            console.error("Erro ao editar personagem:", erro);
            alert("Não foi possível abrir esse personagem para edição.");
        }
    }


    // =====================================
    // EXCLUIR PERSONAGEM
    // =====================================

    async function excluirPersonagem(id) {
        const confirmar = confirm(
            "Tem certeza de que deseja excluir este personagem?"
        );

        if (!confirmar) return;

        try {
            await deleteDoc(
                doc(db, "personagens", id)
            );

            alert("Personagem excluído com sucesso!");

            if (personagemEditandoId === id) {
                limparFormulario();
            }

            await carregarPersonagens();
            await carregarListaPersonagens();

        } catch (erro) {
            console.error("Erro ao excluir personagem:", erro);
            alert("Não foi possível excluir o personagem.");
        }
    }


    // =====================================
    // BOTÃO CANCELAR E NOVO CADASTRO
    // =====================================

    const btnCancelar = document.getElementById("btn-cancelar");

    if (btnCancelar) {
        btnCancelar.addEventListener("click", () => {
            limparFormulario();
        });
    }


    // =====================================
    // INICIALIZAÇÃO
    // =====================================

    await carregarPersonagens();
    await carregarListaPersonagens();

    atualizarPreview();

    console.log("✅ ADDPERS.JS carregado completamente");

});