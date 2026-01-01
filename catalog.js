// MoviesDrive Catalog Module
// Returns categories/filters for browsing

function getCatalogItems() {
    return [
        { title: "Latest", filter: "" },
        { title: "Bollywood", filter: "category/bollywood" },
        { title: "Hollywood", filter: "category/hollywood" },
        { title: "South Hindi", filter: "category/south-indian-hindi-dubbed-movies" },
        { title: "Netflix", filter: "category/netflix" },
        { title: "Amazon Prime", filter: "category/amazon-prime" },
        { title: "Disney+ Hotstar", filter: "category/disney-plus-hotstar" },
        { title: "Web Series", filter: "category/web-series" },
        { title: "4K 2160p", filter: "category/2160p-4k" },
        { title: "1080p", filter: "category/1080p" },
        { title: "720p", filter: "category/720p" }
    ];
}

function getGenres() {
    return [
        { title: "Action", filter: "genre/action" },
        { title: "Comedy", filter: "genre/comedy" },
        { title: "Drama", filter: "genre/drama" },
        { title: "Horror", filter: "genre/horror" },
        { title: "Romance", filter: "genre/romance" },
        { title: "Thriller", filter: "genre/thriller" },
        { title: "Sci-Fi", filter: "genre/sci-fi" },
        { title: "Animation", filter: "genre/animation" }
    ];
}
