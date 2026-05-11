let currentImages = [];
let currentIndex = 0;

async function searchNASA() {
    const query = document.getElementById('searchQuery').value;
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    const resultsContainer = document.getElementById('galleryContainer');
    const galleryWrapper = document.querySelector('.gallery-wrapper');
    
    resultsContainer.innerHTML = '<div style="text-align: center; width: 100%;">Searching the cosmos...</div>';
    
    try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}&start=${startDate}&end=${endDate}`);
        const data = await response.json();
        
        if (data.length === 0) {
            resultsContainer.innerHTML = '<div style="text-align: center; width: 100%;">No images found for this era.</div>';
            galleryWrapper.style.display = 'none';
            return;
        }
        
        currentImages = data;
        currentIndex = 0;
        galleryWrapper.style.display = 'flex';
        renderCard();
    } catch (err) {
        console.error(err);
        resultsContainer.innerHTML = 'Error fetching data. Please try again.';
    }
}

function renderCard() {
    const container = document.getElementById('galleryContainer');
    const item = currentImages[currentIndex];
    
    const dateStr = new Date(item.date_created).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    container.innerHTML = `
        <div class="card animate-fade">
            <div class="card-image-container">
                <img src="${item.image_url}" alt="${item.title}">
            </div>
            <div class="card-content">
                <h2>${item.title}</h2>
                <p>${item.description || 'No description available.'}</p>
                <div class="card-footer">
                    <span class="date">${dateStr}</span>
                    <button class="fav-btn" onclick="favoriteImage()">
                        Favorite
                    </button>
                </div>
            </div>
        </div>
    `;
}

function nextImage() {
    if (currentImages.length === 0) return;
    currentIndex = (currentIndex + 1) % currentImages.length;
    renderCard();
}

function prevImage() {
    if (currentImages.length === 0) return;
    currentIndex = (currentIndex - 1 + currentImages.length) % currentImages.length;
    renderCard();
}

async function favoriteImage() {
    const item = currentImages[currentIndex];
    const btn = document.querySelector('.fav-btn');
    
    try {
        const response = await fetch('/favorites/add', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nasa_id: item.nasa_id,
                title: item.title,
                description: item.description,
                image_url: item.image_url,
                date_created: item.date_created
            })
        });
        
        const resData = await response.json();
        if (response.ok) {
            btn.textContent = 'Favorited!';
            btn.classList.add('active');
            btn.disabled = true;
        } else {
            alert(resData.message || 'Error adding to favorites');
        }
    } catch (err) {
        console.error(err);
        alert('Failed to save to database');
    }
}

async function removeFavorite(id) {
    if (!confirm('Remove from favorites?')) return;
    
    try {
        const response = await fetch(`/favorites/remove/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            location.reload();
        }
    } catch (err) {
        console.error(err);
    }
}

// Event Listeners for form
document.getElementById('searchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    searchNASA();
});
