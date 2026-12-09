import { cart, addtoCart } from "../data/cart.js";
import { products } from "../data/products.js";
import { formatCurrency } from "./utils/money.js";

let productsHTML = "";

products.forEach((products) => {
  productsHTML += `<div class="product-container">
                <div class="product-image-container">
                    <img class="product-image"
                    src="${products.image}">
                </div>

                <div class="product-name limit-text-to-2-lines">
                ${products.name}
                </div>

                <div class="product-rating-container">
                <img class="product-rating-stars"
                src="${products.getStarsURl()}">
                <div class="product-rating-count link-primary">
                ${products.rating.count}
                </div>
                </div>

                <div class="product-price">
                   ${products.getPrice()}
                </div>

                <div class="product-quantity-container">
                    <select class="js-select-option">
                    <option selected value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                    <option value="5">5</option>
                    <option value="6">6</option>
                    <option value="7">7</option>
                    <option value="8">8</option>
                    <option value="9">9</option>
                    <option value="10">10</option>
                    </select>
                </div>
                ${products.extraInfoHTML()}

                <div class="product-spacer"></div>

                <div class="added-to-cart">
                    <img src="images/icons/checkmark.png">
                    Added
                </div>

                <button class="add-to-cart-button button-primary js-add-to-cart" 
                data-product-id="${products.id}">
                    Add to Cart
                </button>
                </div>

`;
});

function updateCartQuantity() {
  let cartQuantity = 0;
  cart.forEach((cartitem) => {
    cartQuantity += cartitem.quantity;
  });
  document.querySelector(".js-cart-quantity").innerHTML = cartQuantity;
}

document.querySelector(".js-products-grid").innerHTML = productsHTML;
updateCartQuantity();

document.querySelectorAll(".js-add-to-cart").forEach((button) => {
  button.addEventListener("click", () => {
    const productId = button.dataset.productId;
    const container = button.closest(".product-container");
    const select = container?.querySelector(".js-select-option");
    const quantity = Number(select?.value) || 1;
    addtoCart(productId, quantity);
    updateCartQuantity();
  });
});
