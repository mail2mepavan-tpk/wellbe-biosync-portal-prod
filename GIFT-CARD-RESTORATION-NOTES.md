# Gift Card Functionality Restoration Notes

## Date Changed: January 13, 2025

### Original Gift Card Implementation (Before Square Redirect)

The gift card functionality was changed from an in-cart system to a Square redirect. Here's how to restore the original functionality when you're ready to process gift cards through your own system:

## Original HTML Code

Replace this current code in `shop.html` (around line 779-781):

```html
<a href="https://app.squareup.com/gift/44NABNZC2R8H9/order" target="_blank" rel="noopener noreferrer" class="add-to-cart" style="display: inline-block; text-decoration: none; text-align: center;">
    <i class="fas fa-gift"></i> Purchase Gift Cards
</a>
```

With the original code:

```html
<div class="gift-card-controls" style="margin: 1rem 0;">
    <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">How many gift cards?</label>
    <select id="giftcard-quantity" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 1rem;">
        <option value="1">1 Gift Card</option>
        <option value="2">2 Gift Cards</option>
        <option value="3">3 Gift Cards</option>
        <option value="4">4 Gift Cards</option>
        <option value="5">5 Gift Cards (Maximum)</option>
    </select>
</div>
<button class="add-to-cart" onclick="addGiftCardsToCart()">
    <i class="fas fa-cart-plus"></i> Add Gift Cards
</button>
```

## Original JavaScript Function

The `addGiftCardsToCart()` function (starting around line 830 in shop.html) handles the gift card addition:

```javascript
// Add gift cards to cart with quantity selector
function addGiftCardsToCart() {
    const quantity = parseInt(document.getElementById('giftcard-quantity').value);
    
    // Create multiple gift card entries with placeholder amounts
    for (let i = 0; i < quantity; i++) {
        const uniqueId = 'giftcard_' + Date.now() + '_' + i + '_' + Math.random().toString(36).substr(2, 6);
        cart.push({
            id: uniqueId,
            name: 'Gift Card',
            price: 2500, // Default $25
            quantity: 1,
            category: 'gift-cards',
            giftCardAmount: 25 // Track the gift card amount separately
        });
    }
    
    saveCart(cart);
    updateCartCount();
    showCartSlide();
}
```

## How the Original System Worked

1. **Quantity Selection**: Users could select 1-5 gift cards using a dropdown
2. **Cart Integration**: Gift cards were added to the shopping cart with a default $25 value
3. **Unique IDs**: Each gift card got a unique ID to prevent duplicates
4. **Category Tracking**: Gift cards were marked with `category: 'gift-cards'` for special handling
5. **Amount Flexibility**: The system tracked `giftCardAmount` separately from price for custom amounts

## Additional Features in Original System

The cart display (around line 900-920) had special handling for gift cards:
- Custom amount inputs for each gift card ($25-$1000)
- Individual removal buttons
- Amount validation
- Dynamic total calculation

## To Fully Restore

1. Replace the HTML as shown above
2. Ensure the `addGiftCardsToCart()` function is still in the code
3. Check that the cart display still has gift card amount handling
4. Test the checkout flow to ensure gift cards are processed correctly
5. Verify the backend can handle gift card purchases

## Current Square URL for Reference
`https://app.squareup.com/gift/44NABNZC2R8H9/order`

---
**Note**: This documentation was created on January 13, 2025, when the gift card functionality was changed from in-cart processing to Square redirect at Silvio's request.