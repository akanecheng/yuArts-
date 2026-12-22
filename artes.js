
import { db } from "./firebase-config.js";

import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {

    // MENU MOBILE
    const menuToggle = document.getElementById("menuToggle");
    const navDrawer = document.getElementById("navDrawer");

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

    const galleryGrid = document.getElementById("gallery-grid");

    // CARREGAR ARTES DO FIRESTORE
    async function carregarArtes() {
        galleryGrid.textContent = "Carregando desenhos...";

        try {
            const resultado = await getDocs(collection(db, "artes"));

            galleryGrid.innerHTML = "";

            if (resultado.empty) {
                galleryGrid.textContent = "Ainda não há desenhos publicados.";
                return;
            }

            resultado.docs.forEach(documento => {
                const arte = documento.data();

                const card = document.createElement("article");
                card.className = "card";

                const imagem = document.createElement("img");
                imagem.src = arte.imagemBase64 || "";
                imagem.alt = arte.titulo || "Desenho";
                imagem.loading = "lazy";

                const info = document.createElement("div");
                info.className = "card-info";

                const titulo = document.createElement("h3");
                titulo.className = "card-title";
                titulo.textContent = arte.titulo || "Sem título";

                const descricao = document.createElement("p");
                descricao.className = "card-subtitle";
                descricao.textContent = arte.descricao || "Sem descrição.";

                info.append(titulo, descricao);
                card.append(imagem, info);

                galleryGrid.appendChild(card);
            });

        } catch (erro) {
            console.error("Erro ao carregar desenhos:", erro);
            galleryGrid.textContent =
                "Não foi possível carregar os desenhos. Tente novamente.";
        }
    }

    carregarArtes();
});
