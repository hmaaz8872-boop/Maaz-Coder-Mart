document.addEventListener("DOMContentLoaded", function () {
    const navigation = document.querySelector("nav");

    if (!navigation) {
        return;
    }

    const searchInput = navigation.querySelector('input[type="text"]');
    const navigationLinks = navigation.querySelector("ul");
    const shopButtons = Array.from(document.querySelectorAll("button")).filter(function (button) {
        return button.textContent.trim().toLowerCase() === "shop now";
    });

    const message = document.createElement("p");
    message.className = "site-message";
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "polite");
    message.hidden = true;
    navigation.insertAdjacentElement("afterend", message);

    let messageTimer;

    function showMessage(text) {
        message.textContent = text;
        message.hidden = false;
        window.clearTimeout(messageTimer);
        messageTimer = window.setTimeout(function () {
            message.hidden = true;
        }, 3500);
    }

    const menuButton = document.createElement("button");
    menuButton.className = "menu-toggle";
    menuButton.type = "button";
    menuButton.setAttribute("aria-label", "Open navigation menu");
    menuButton.setAttribute("aria-expanded", "false");

    const menuIcon = document.createElement("span");
    menuIcon.className = "menu-icon";
    menuIcon.setAttribute("aria-hidden", "true");

    for (let lineNumber = 0; lineNumber < 3; lineNumber += 1) {
        const line = document.createElement("span");
        menuIcon.appendChild(line);
    }

    const menuLabel = document.createElement("span");
    menuLabel.className = "menu-label";
    menuLabel.textContent = "Menu";
    menuButton.appendChild(menuIcon);
    menuButton.appendChild(menuLabel);

    if (navigationLinks) {
        navigation.insertBefore(menuButton, navigationLinks);
    }

    function setMenuOpen(isOpen) {
        navigation.classList.toggle("menu-open", isOpen);
        menuButton.setAttribute("aria-expanded", String(isOpen));
        menuButton.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
        menuLabel.textContent = isOpen ? "Close" : "Menu";
    }

    menuButton.addEventListener("click", function () {
        setMenuOpen(!navigation.classList.contains("menu-open"));
    });

    if (navigationLinks) {
        navigationLinks.addEventListener("click", function (event) {
            if (event.target.closest("a")) {
                setMenuOpen(false);
            }
        });
    }

    const productCards = Array.from(document.querySelectorAll(".cards > *, .cards-2 > *, .cards-3 > *"))
        .filter(function (card) {
            return card.querySelector("h2") && card.querySelector("h3");
        });

    const storageKey = "maazMartCart";
    let cart = [];

    try {
        const savedCart = window.localStorage.getItem(storageKey);

        if (savedCart) {
            const parsedCart = JSON.parse(savedCart);

            if (!Array.isArray(parsedCart)) {
                throw new Error("Saved cart data is not a list.");
            }

            cart = parsedCart.filter(function (item) {
                return item && typeof item.id === "string" &&
                    typeof item.name === "string" &&
                    Number.isFinite(item.price) &&
                    Number.isInteger(item.quantity) &&
                    item.quantity > 0;
            });

            if (cart.length !== parsedCart.length) {
                showMessage("Some invalid items in your saved cart were skipped.");
            }
        }
    } catch (error) {
        console.error("Could not load the saved cart.", error);
        showMessage("Saved cart could not be loaded. You can still add items in this visit.");
    }

    const cartButton = document.createElement("button");
    cartButton.className = "cart-toggle";
    cartButton.type = "button";
    cartButton.textContent = "Cart (0)";
    cartButton.setAttribute("aria-label", "Open shopping cart");
    navigation.appendChild(cartButton);

    const cartOverlay = document.createElement("div");
    cartOverlay.className = "cart-overlay";
    cartOverlay.hidden = true;
    cartOverlay.innerHTML =
        '<section class="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">' +
            '<div class="cart-header">' +
                '<h2 id="cart-title">Your Cart</h2>' +
                '<button class="cart-close" type="button" aria-label="Close cart">Close</button>' +
            '</div>' +
            '<ul class="cart-items"></ul>' +
            '<p class="cart-total"></p>' +
            '<div class="cart-actions">' +
                '<button class="cart-clear" type="button">Clear Cart</button>' +
                '<button class="cart-continue" type="button">Continue Shopping</button>' +
            '</div>' +
        '</section>';
    document.body.appendChild(cartOverlay);

    const cartList = cartOverlay.querySelector(".cart-items");
    const cartTotal = cartOverlay.querySelector(".cart-total");

    function saveCart() {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(cart));
            return true;
        } catch (error) {
            console.error("Could not save the cart.", error);
            return false;
        }
    }

    function updateCartButton() {
        const itemCount = cart.reduce(function (total, item) {
            return total + item.quantity;
        }, 0);

        cartButton.textContent = "Cart (" + itemCount + ")";
        cartButton.setAttribute("aria-label", "Open shopping cart with " + itemCount + " items");
    }

    function renderCart() {
        cartList.textContent = "";

        if (cart.length === 0) {
            const emptyMessage = document.createElement("li");
            emptyMessage.className = "empty-cart";
            emptyMessage.textContent = "Your cart is empty.";
            cartList.appendChild(emptyMessage);
            cartTotal.textContent = "Total: Rs: 0";
            return;
        }

        let totalPrice = 0;

        cart.forEach(function (item) {
            totalPrice += item.price * item.quantity;

            const listItem = document.createElement("li");
            listItem.className = "cart-item";

            const itemDetails = document.createElement("span");
            itemDetails.className = "cart-item-details";
            itemDetails.textContent = item.name + " × " + item.quantity +
                " — Rs: " + (item.price * item.quantity).toLocaleString("en-PK");

            const removeButton = document.createElement("button");
            removeButton.className = "cart-remove";
            removeButton.type = "button";
            removeButton.textContent = "Remove";
            removeButton.dataset.removeId = item.id;

            listItem.appendChild(itemDetails);
            listItem.appendChild(removeButton);
            cartList.appendChild(listItem);
        });

        cartTotal.textContent = "Total: Rs: " + totalPrice.toLocaleString("en-PK");
    }

    function openCart() {
        renderCart();
        cartOverlay.hidden = false;
        document.body.classList.add("cart-open");
        cartOverlay.querySelector(".cart-close").focus();
    }

    function closeCart() {
        cartOverlay.hidden = true;
        document.body.classList.remove("cart-open");
        cartButton.focus();
    }

    function addProductToCart(button) {
        const card = button.closest(".card, [class*='card-']");

        if (!card) {
            return;
        }

        const name = card.querySelector("h2").textContent.trim();
        const priceText = card.querySelector("h3").textContent;
        const price = Number(priceText.replace(/[^\d]/g, ""));

        if (!name || !Number.isFinite(price) || price <= 0) {
            showMessage("This product does not have a valid name or price.");
            return;
        }

        const id = window.location.pathname + "::" + name;
        const existingItem = cart.find(function (item) {
            return item.id === id;
        });

        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ id: id, name: name, price: price, quantity: 1 });
        }

        updateCartButton();

        if (saveCart()) {
            showMessage(name + " added to your cart.");
        } else {
            showMessage(name + " added for this visit, but the cart could not be saved.");
        }
    }

    function filterProducts(searchText) {
        const query = searchText.trim().toLowerCase();

        if (productCards.length === 0) {
            if (query) {
                showMessage("Press Enter to search the store for " + searchText.trim() + ".");
            } else {
                message.hidden = true;
            }

            return;
        }

        let visibleCount = 0;

        productCards.forEach(function (card) {
            const matches = card.textContent.toLowerCase().includes(query);
            card.hidden = !matches;

            if (matches) {
                visibleCount += 1;
            }
        });

        document.querySelectorAll(".cards, .cards-2, .cards-3").forEach(function (group) {
            const groupHasVisibleCard = Array.from(group.children).some(function (card) {
                return !card.hidden && card.querySelector("h2");
            });

            group.hidden = query !== "" && !groupHasVisibleCard;
        });

        if (!query) {
            message.hidden = true;
        } else if (visibleCount === 0) {
            showMessage("No products found on this page. Press Enter to search other categories.");
        } else {
            showMessage(visibleCount + " product" + (visibleCount === 1 ? "" : "s") + " found.");
        }
    }

    function findCategoryPage(searchText) {
        const query = searchText.toLowerCase();
        const categories = [
            { words: ["case", "cover"], page: "case.html" },
            { words: ["phone", "mobile", "smartphone"], page: "phone.html" },
            { words: ["wallet"], page: "wallet.html" },
            { words: ["purse", "handbag"], page: "purse.html" },
            { words: ["women watch", "ladies watch"], page: "women watch.html" },
            { words: ["watch"], page: "men.html" },
            { words: ["women", "dress", "frock", "kurti"], page: "women.html" },
            { words: ["men", "shirt", "hoodie", "jeans"], page: "mens.html" }
        ];

        const category = categories.find(function (item) {
            return item.words.some(function (word) {
                return query.includes(word);
            });
        });

        return category ? category.page : "";
    }

    function handleSearchSubmit() {
        if (!searchInput) {
            return;
        }

        const hasVisibleProducts = productCards.some(function (card) {
            return !card.hidden;
        });

        if (hasVisibleProducts) {
            return;
        }

        const page = findCategoryPage(searchInput.value.trim());

        if (page) {
            window.location.href = page;
        } else if (productCards.length > 0) {
            filterProducts(searchInput.value);
        } else if (searchInput.value.trim()) {
            showMessage("Try a category such as phones, watches, wallets, purses, or clothes.");
        }
    }

    function handleShopNow() {
        const firstVisibleProduct = productCards.find(function (card) {
            return !card.hidden;
        });

        if (firstVisibleProduct) {
            firstVisibleProduct.scrollIntoView({ behavior: "smooth", block: "center" });
        } else if (window.location.pathname.toLowerCase().endsWith("index.html") ||
            window.location.pathname === "/" || window.location.pathname === "") {
            window.location.href = "mens.html";
        } else {
            showMessage("Products are not available on this page.");
        }
    }

    navigation.addEventListener("click", function (event) {
        if (event.target.closest("button") === cartButton) {
            openCart();
        }
    });

    document.body.addEventListener("click", function (event) {
        const button = event.target.closest("button");

        if (!button) {
            return;
        }

        if (button.textContent.trim().toLowerCase() === "add to cart") {
            addProductToCart(button);
        }
    });

    if (searchInput) {
        searchInput.setAttribute("aria-label", "Search products");
        searchInput.addEventListener("input", function () {
            filterProducts(searchInput.value);
        });
        searchInput.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                handleSearchSubmit();
            }
        });
    }

    cartOverlay.addEventListener("click", function (event) {
        if (event.target === cartOverlay || event.target.closest(".cart-close, .cart-continue")) {
            closeCart();
            return;
        }

        const removeButton = event.target.closest(".cart-remove");

        if (removeButton) {
            cart = cart.filter(function (item) {
                return item.id !== removeButton.dataset.removeId;
            });
            updateCartButton();
            renderCart();

            if (!saveCart()) {
                showMessage("Item removed for this visit, but the cart could not be saved.");
            }
        }

        if (event.target.closest(".cart-clear")) {
            cart = [];
            updateCartButton();
            renderCart();

            if (!saveCart()) {
                showMessage("Cart cleared for this visit, but the change could not be saved.");
            }
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !cartOverlay.hidden) {
            closeCart();
        }
    });

    shopButtons.forEach(function (button) {
        button.classList.add("shop-button");
        button.addEventListener("click", handleShopNow);
    });

    updateCartButton();
});