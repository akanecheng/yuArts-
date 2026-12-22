
import { db, auth } from "./firebase-config.js";

import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";


// CONFIGURAÇÃO
const EMAIL_ADMIN = "polyanadesn02@gmail.com";
const LIMITE_IMAGEM = 850000;

// ELEMENTOS
const form = document.getElementById("art-form");
const inputId = document.getElementById("art-id");
const inputImagem = document.getElementById("art-image");
const inputTitulo = document.getElementById("art-title");
const inputDescricao = document.getElementById("art-description");

const uploadArea = document.getElementById("upload-area");
const previewContainer = document.getElementById("image-preview-container");
const previewImagem = document.getElementById("image-preview");
const btnRemoverImagem = document.getElementById("remove-image");

const selecaoPersonagens = document.getElementById("characters-selection");
const btnSalvar = document.getElementById("btn-save-art");
const btnCancelar = document.getElementById("btn-cancel-edit");
const mensagem = document.getElementById("form-message");
const listaArtes = document.getElementById("published-arts");

const menuToggle = document.getElementById("menuToggle");
const navDrawer = document.getElementById("navDrawer");

let imagemAtual = "";
let personagensCache = [];

// MENU MOBILE
if (menuToggle && navDrawer) {
    menuToggle.addEventListener("click", () => {
        const aberto = navDrawer.classList.toggle("open");
        menuToggle.setAttribute("aria-expanded", aberto);
    });

    navDrawer.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navDrawer.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
        });
    });
}

// MENSAGENS
function mostrarMensagem(texto, tipo = "info") {
    mensagem.textContent = texto;
    mensagem.dataset.type = tipo;
}

// AUTENTICAÇÃO
function bloquearFormulario() {
    form.querySelectorAll("input, textarea, button").forEach(elemento => {
        elemento.disabled = true;
    });

    mostrarMensagem(
        "Acesso restrito. Entre com a conta de administradora para gerenciar as artes.",
        "error"
    );
}

onAuthStateChanged(auth, async usuario => {
    if (!usuario || usuario.email !== EMAIL_ADMIN) {
        bloquearFormulario();
        return;
    }

    form.querySelectorAll("input, textarea, button").forEach(elemento => {
        elemento.disabled = false;
    });

    await carregarPersonagens();
    await carregarArtes();
});

// ESCOLHER IMAGEM DA GALERIA
uploadArea.addEventListener("click", () => {
    inputImagem.click();
});

inputImagem.addEventListener("change", () => {
    const arquivo = inputImagem.files[0];

    if (!arquivo) return;

    if (!arquivo.type.startsWith("image/")) {
        mostrarMensagem("Selecione um arquivo de imagem válido.", "error");
        inputImagem.value = "";
        return;
    }

    const urlTemporaria = URL.createObjectURL(arquivo);

    previewImagem.src = urlTemporaria;
    previewContainer.hidden = false;

    mostrarMensagem("Imagem selecionada. Ela será comprimida ao salvar.");
});

// REMOVER IMAGEM
btnRemoverImagem.addEventListener("click", () => {
    inputImagem.value = "";
    imagemAtual = "";
    previewImagem.src = "";
    previewContainer.hidden = true;
});

// CONVERTER BLOB EM BASE64
function blobParaBase64(blob) {
    return new Promise((resolve, reject) => {
        const leitor = new FileReader();

        leitor.onload = () => resolve(leitor.result);
        leitor.onerror = reject;

        leitor.readAsDataURL(blob);
    });
}

// COMPRIMIR IMAGEM
async function comprimirImagem(arquivo) {
    const imagem = await createImageBitmap(arquivo);

    const tamanhos = [1600, 1400, 1200, 1000, 800];
    const qualidades = [0.82, 0.72, 0.62, 0.52];

    let melhorResultado = null;

    for (const tamanhoMaximo of tamanhos) {
        const proporcao = Math.min(
            1,
            tamanhoMaximo / Math.max(imagem.width, imagem.height)
        );

        const largura = Math.round(imagem.width * proporcao);
        const altura = Math.round(imagem.height * proporcao);

        const canvas = document.createElement("canvas");
        canvas.width = largura;
        canvas.height = altura;

        const contexto = canvas.getContext("2d");
        contexto.drawImage(imagem, 0, 0, largura, altura);

        for (const qualidade of qualidades) {
            const blob = await new Promise(resolve => {
                canvas.toBlob(
                    resolve,
                    "image/webp",
                    qualidade
                );
            });

            if (!blob) continue;

            const base64 = await blobParaBase64(blob);
            melhorResultado = base64;

            if (base64.length <= LIMITE_IMAGEM) {
                imagem.close();
                return base64;
            }
        }
    }

    imagem.close();

    if (melhorResultado && melhorResultado.length <= LIMITE_IMAGEM) {
        return melhorResultado;
    }

    throw new Error(
        "A imagem ainda está muito grande. Escolha uma imagem menor."
    );
}

// CARREGAR PERSONAGENS
async function carregarPersonagens() {
    try {
        const resultado = await getDocs(collection(db, "personagens"));

        personagensCache = resultado.docs.map(item => ({
            id: item.id,
            ...item.data()
        }));

        personagensCache.sort((a, b) =>
            (a.nome || "").localeCompare(b.nome || "")
        );

        selecaoPersonagens.innerHTML = "";

        if (personagensCache.length === 0) {
            selecaoPersonagens.textContent =
                "Nenhum personagem cadastrado.";
            return;
        }

        personagensCache.forEach(personagem => {
            const label = document.createElement("label");
            label.className = "character-option";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = personagem.id;
            checkbox.name = "personagens";

            const nome = document.createElement("span");
            nome.textContent = personagem.nome || "Sem nome";

            label.append(checkbox, nome);
            selecaoPersonagens.appendChild(label);
        });

    } catch (erro) {
        console.error("Erro ao carregar personagens:", erro);
        mostrarMensagem("Não foi possível carregar os personagens.", "error");
    }
}

// OBTER PERSONAGENS SELECIONADOS
function obterPersonagensSelecionados() {
    return Array.from(
        selecaoPersonagens.querySelectorAll(
            'input[name="personagens"]:checked'
        )
    ).map(input => input.value);
}

// CRIAR ELEMENTO DE TEXTO COM SEGURANÇA
function criarTexto(tag, classe, conteudo) {
    const elemento = document.createElement(tag);
    elemento.className = classe;
    elemento.textContent = conteudo || "";
    return elemento;
}

// CARREGAR ARTES PUBLICADAS
async function carregarArtes() {
    try {
        const resultado = await getDocs(collection(db, "artes"));

        listaArtes.innerHTML = "";

        if (resultado.empty) {
            listaArtes.textContent = "Nenhuma arte publicada ainda.";
            return;
        }

        resultado.docs.forEach(item => {
            const arte = {
                id: item.id,
                ...item.data()
            };

            const card = document.createElement("article");
            card.className = "published-art-card";

            const imagem = document.createElement("img");
            imagem.src = arte.imagemBase64 || "";
            imagem.alt = arte.titulo || "Desenho";
            imagem.loading = "lazy";

            const info = document.createElement("div");
            info.className = "published-art-info";

            info.appendChild(
                criarTexto("h3", "art-title", arte.titulo)
            );

            info.appendChild(
                criarTexto("p", "art-description", arte.descricao)
            );

            const nomes = (arte.personagens || [])
                .map(id => personagensCache.find(p => p.id === id)?.nome)
                .filter(Boolean);

            info.appendChild(
                criarTexto(
                    "p",
                    "art-characters",
                    nomes.length ? nomes.join(", ") : "Sem personagens associados"
                )
            );

            const acoes = document.createElement("div");
            acoes.className = "art-actions";

            const btnEditar = document.createElement("button");
            btnEditar.type = "button";
            btnEditar.textContent = "Editar";
            btnEditar.addEventListener("click", () => editarArte(arte));

            const btnExcluir = document.createElement("button");
            btnExcluir.type = "button";
            btnExcluir.textContent = "Excluir";
            btnExcluir.addEventListener("click", () => excluirArte(arte.id));

            acoes.append(btnEditar, btnExcluir);
            info.appendChild(acoes);

            card.append(imagem, info);
            listaArtes.appendChild(card);
        });

    } catch (erro) {
        console.error("Erro ao carregar artes:", erro);
        mostrarMensagem("Erro ao carregar as artes publicadas.", "error");
    }
}

// SALVAR OU EDITAR ARTE
form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const usuario = auth.currentUser;

    if (!usuario || usuario.email !== EMAIL_ADMIN) {
        mostrarMensagem("Você não tem permissão para salvar artes.", "error");
        return;
    }

    const titulo = inputTitulo.value.trim();
    const descricao = inputDescricao.value.trim();
    const personagens = obterPersonagensSelecionados();

    if (!titulo) {
        mostrarMensagem("Informe o título do desenho.", "error");
        return;
    }

    if (!imagemAtual && !inputImagem.files[0]) {
        mostrarMensagem("Escolha uma imagem para o desenho.", "error");
        return;
    }

    btnSalvar.disabled = true;
    mostrarMensagem("Preparando imagem e salvando...");

    try {
        let imagemBase64 = imagemAtual;

        if (inputImagem.files[0]) {
            imagemBase64 = await comprimirImagem(inputImagem.files[0]);
        }

        const dadosArte = {
            titulo,
            descricao,
            imagemBase64,
            personagens,
            atualizadoEm: new Date().toISOString()
        };

        if (inputId.value) {
            await updateDoc(
                doc(db, "artes", inputId.value),
                dadosArte
            );

            mostrarMensagem("Arte atualizada com sucesso!", "success");

        } else {
            dadosArte.criadoEm = new Date().toISOString();

            await addDoc(
                collection(db, "artes"),
                dadosArte
            );

            mostrarMensagem("Arte publicada com sucesso!", "success");
        }

        limparFormulario();
        await carregarArtes();

    } catch (erro) {
        console.error("Erro ao salvar arte:", erro);
        mostrarMensagem(
            erro.message || "Não foi possível salvar a arte.",
            "error"
        );

    } finally {
        btnSalvar.disabled = false;
    }
});

// EDITAR ARTE
function editarArte(arte) {
    inputId.value = arte.id;
    inputTitulo.value = arte.titulo || "";
    inputDescricao.value = arte.descricao || "";

    imagemAtual = arte.imagemBase64 || "";

    previewImagem.src = imagemAtual;
    previewContainer.hidden = !imagemAtual;

    inputImagem.value = "";

    selecaoPersonagens
        .querySelectorAll('input[name="personagens"]')
        .forEach(checkbox => {
            checkbox.checked = (arte.personagens || [])
                .includes(checkbox.value);
        });

    btnSalvar.textContent = "Salvar alterações";
    btnCancelar.hidden = false;

    mostrarMensagem("Editando desenho: " + arte.titulo);

    form.scrollIntoView({ behavior: "smooth" });
}

// CANCELAR EDIÇÃO
btnCancelar.addEventListener("click", limparFormulario);

// LIMPAR FORMULÁRIO
function limparFormulario() {
    form.reset();

    inputId.value = "";
    imagemAtual = "";

    previewImagem.src = "";
    previewContainer.hidden = true;

    btnSalvar.textContent = "Publicar desenho";
    btnCancelar.hidden = true;

    selecaoPersonagens
        .querySelectorAll('input[name="personagens"]')
        .forEach(checkbox => {
            checkbox.checked = false;
        });

    mostrarMensagem("Formulário pronto para uma nova arte.");
}

// EXCLUIR ARTE
async function excluirArte(id) {
    const usuario = auth.currentUser;

    if (!usuario || usuario.email !== EMAIL_ADMIN) {
        mostrarMensagem("Você não tem permissão para excluir artes.", "error");
        return;
    }

    if (!confirm("Tem certeza de que deseja excluir este desenho?")) {
        return;
    }

    try {
        await deleteDoc(doc(db, "artes", id));

        mostrarMensagem("Desenho excluído com sucesso!", "success");

        if (inputId.value === id) {
            limparFormulario();
        }

        await carregarArtes();

    } catch (erro) {
        console.error("Erro ao excluir arte:", erro);
        mostrarMensagem("Não foi possível excluir o desenho.", "error");
    }
}
