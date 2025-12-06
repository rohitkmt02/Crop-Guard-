export function generateAmazonLink(productName) {
    const baseUrl = "https://www.amazon.in/s";
    const params = new URLSearchParams({
        k: `${productName} agriculture`, // Add 'agriculture' to refine search
        tag: "farmerai-21" // Hypothetical affiliate tag
    });
    return `${baseUrl}?${params.toString()}`;
}

export function generateAgriPortalLink(productName) {
    // Hypothetical portal
    const baseUrl = "https://www.agri-portal.in/search";
    const params = new URLSearchParams({
        q: productName
    });
    return `${baseUrl}?${params.toString()}`;
}
