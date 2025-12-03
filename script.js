// ===== API 설정 =====
const API_KEY = '4195104baf747aa64b6a289beb8952af';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';

// ===== API 호출 함수 =====
async function fetchAPI(endpoint, params = {}) {
    const url = new URL(`${BASE_URL}${endpoint}`);
    url.searchParams.append('api_key', API_KEY);
    url.searchParams.append('language', 'ko-KR');
    
    Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value);
    });
    
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('API 요청 실패');
        return await response.json();
    } catch (error) {
        console.error('API 오류:', error);
        return null;
    }
}

// ===== TV 시리즈 API 함수들 =====
async function getAiringToday() {
    return await fetchAPI('/tv/airing_today');
}

async function getOnTheAir() {
    return await fetchAPI('/tv/on_the_air');
}

async function getPopularTV() {
    return await fetchAPI('/tv/popular');
}

async function getTopRatedTV() {
    return await fetchAPI('/tv/top_rated');
}

async function getTVDetails(seriesId) {
    return await fetchAPI(`/tv/${seriesId}`);
}

// 제공해주신 API 엔드포인트 사용
async function getSeasonDetails(seriesId, seasonNumber) {
    return await fetchAPI(`/tv/${seriesId}/season/${seasonNumber}`);
}

// ===== 이미지 URL 생성 =====
function getImageUrl(path, size = 'w500') {
    if (!path) return 'https://via.placeholder.com/500x750/1a1a1a/666?text=No+Image';
    return `${IMAGE_BASE}/${size}${path}`;
}

function getBackdropUrl(path, size = 'original') {
    if (!path) return 'https://via.placeholder.com/1920x1080/1a1a1a/666?text=No+Image';
    return `${IMAGE_BASE}/${size}${path}`;
}

// ===== 카드 생성 =====
function createCard(show) {
    const card = document.createElement('div');
    card.className = 'card';
    card.onclick = () => openModal(show.id);
    
    const rating = (show.vote_average * 10).toFixed(0);
    const year = show.first_air_date ? show.first_air_date.substring(0, 4) : 'N/A';
    
    card.innerHTML = `
        ${show.vote_average >= 8 ? '<span class="card-badge">TOP</span>' : ''}
        <img class="card-image" 
             src="${getImageUrl(show.poster_path)}" 
             alt="${show.name}"
             loading="lazy"
             onerror="this.src='https://via.placeholder.com/500x750/1a1a1a/666?text=No+Image'">
        <div class="card-overlay">
            <div class="card-title">${show.name}</div>
            <div class="card-info">
                <span class="card-rating">⭐ ${rating}%</span>
                <span>${year}</span>
            </div>
        </div>
    `;
    
    return card;
}

// ===== 슬라이더에 카드 추가 =====
function populateSlider(sliderId, shows) {
    const slider = document.getElementById(sliderId);
    if (!slider || !shows) return;
    
    slider.innerHTML = '';
    shows.forEach(show => {
        slider.appendChild(createCard(show));
    });
}

// ===== 슬라이더 네비게이션 =====
function slide(sliderId, direction) {
    const slider = document.getElementById(sliderId);
    if (!slider) return;
    
    const scrollAmount = 800;
    slider.scrollBy({
        left: direction * scrollAmount,
        behavior: 'smooth'
    });
}

// ===== 히어로 섹션 설정 =====
let heroShows = [];
let currentHeroIndex = 0;

function updateHero(show) {
    const hero = document.getElementById('hero');
    const heroTitle = document.getElementById('heroTitle');
    const heroDescription = document.getElementById('heroDescription');
    const heroMeta = document.getElementById('heroMeta');
    
    hero.style.backgroundImage = `url(${getBackdropUrl(show.backdrop_path)})`;
    heroTitle.textContent = show.name;
    heroDescription.textContent = show.overview || '줄거리 정보가 없습니다.';
    
    const rating = (show.vote_average * 10).toFixed(0);
    const year = show.first_air_date ? show.first_air_date.substring(0, 4) : 'N/A';
    
    heroMeta.innerHTML = `
        <span class="rating">${rating}% 일치</span>
        <span>📅 ${year}</span>
        <span>⭐ ${show.vote_average.toFixed(1)}</span>
    `;
}

function rotateHero() {
    if (heroShows.length === 0) return;
    currentHeroIndex = (currentHeroIndex + 1) % heroShows.length;
    updateHero(heroShows[currentHeroIndex]);
}

// ===== 모달 =====
let currentSeriesId = null;
let currentSeasonNumber = 1;

async function openModal(seriesId) {
    currentSeriesId = seriesId;
    currentSeasonNumber = 1;
    
    const modal = document.getElementById('modal');
    const modalBackdrop = document.getElementById('modalBackdrop');
    const modalTitle = document.getElementById('modalTitle');
    const modalMeta = document.getElementById('modalMeta');
    const modalOverview = document.getElementById('modalOverview');
    const modalSeasons = document.getElementById('modalSeasons');
    const modalEpisodes = document.getElementById('modalEpisodes');
    
    // 로딩 표시
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    modalTitle.textContent = '로딩중...';
    modalOverview.textContent = '';
    modalSeasons.innerHTML = '';
    modalEpisodes.innerHTML = '';
    
    // 시리즈 상세 정보 가져오기
    const details = await getTVDetails(seriesId);
    if (!details) {
        modalTitle.textContent = '정보를 불러올 수 없습니다.';
        return;
    }
    
    // 모달 정보 표시
    modalBackdrop.style.backgroundImage = `url(${getBackdropUrl(details.backdrop_path)})`;
    modalTitle.textContent = details.name;
    
    const rating = (details.vote_average * 10).toFixed(0);
    const year = details.first_air_date ? details.first_air_date.substring(0, 4) : 'N/A';
    const status = details.status === 'Returning Series' ? '방영중' : 
                   details.status === 'Ended' ? '종영' : details.status;
    
    modalMeta.innerHTML = `
        <span class="match">${rating}% 일치</span>
        <span>${year}</span>
        <span>${details.number_of_seasons}개 시즌</span>
        <span>${status}</span>
    `;
    
    modalOverview.textContent = details.overview || '줄거리 정보가 없습니다.';
    
    // 시즌 버튼 생성
    if (details.seasons && details.seasons.length > 0) {
        modalSeasons.innerHTML = `
            <h3>시즌 선택</h3>
            <div class="season-selector">
                ${details.seasons
                    .filter(s => s.season_number > 0)
                    .map(s => `
                        <button class="season-btn ${s.season_number === 1 ? 'active' : ''}" 
                                onclick="loadSeason(${seriesId}, ${s.season_number})">
                            시즌 ${s.season_number}
                        </button>
                    `).join('')}
            </div>
        `;
        
        // 첫 번째 시즌 에피소드 로드
        await loadSeason(seriesId, 1);
    }
}

async function loadSeason(seriesId, seasonNumber) {
    currentSeasonNumber = seasonNumber;
    const modalEpisodes = document.getElementById('modalEpisodes');
    
    // 버튼 활성화 상태 업데이트
    document.querySelectorAll('.season-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.textContent.includes(`시즌 ${seasonNumber}`)) {
            btn.classList.add('active');
        }
    });
    
    // 로딩 표시
    modalEpisodes.innerHTML = `
        <h3>에피소드</h3>
        <div class="loading"><div class="spinner"></div></div>
    `;
    
    // 시즌 정보 가져오기 (제공해주신 API 사용)
    const seasonData = await getSeasonDetails(seriesId, seasonNumber);
    
    if (!seasonData || !seasonData.episodes) {
        modalEpisodes.innerHTML = `
            <h3>에피소드</h3>
            <p style="color: #999;">에피소드 정보를 불러올 수 없습니다.</p>
        `;
        return;
    }
    
    // 에피소드 목록 표시
    modalEpisodes.innerHTML = `
        <h3>에피소드 (${seasonData.episodes.length}개)</h3>
        <div class="episode-list">
            ${seasonData.episodes.map(ep => `
                <div class="episode-item">
                    <img class="episode-thumb" 
                         src="${getImageUrl(ep.still_path, 'w300')}" 
                         alt="${ep.name}"
                         onerror="this.src='https://via.placeholder.com/300x170/1a1a1a/666?text=No+Image'">
                    <div class="episode-info">
                        <div>
                            <span class="episode-number">${ep.episode_number}</span>
                            <span class="episode-title">${ep.name}</span>
                        </div>
                        <div class="episode-runtime">${ep.runtime ? ep.runtime + '분' : ''}</div>
                        <p class="episode-desc">${ep.overview || '줄거리 정보가 없습니다.'}</p>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function closeModal() {
    const modal = document.getElementById('modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// ESC 키로 모달 닫기
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// 모달 배경 클릭으로 닫기
document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') closeModal();
});

// ===== 네비게이션 스크롤 효과 =====
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// ===== 초기화 =====
async function init() {
    // 모든 데이터 동시에 가져오기
    const [airingToday, onTheAir, popular, topRated] = await Promise.all([
        getAiringToday(),
        getOnTheAir(),
        getPopularTV(),
        getTopRatedTV()
    ]);
    
    // 슬라이더 채우기
    if (airingToday?.results) populateSlider('airingToday', airingToday.results);
    if (onTheAir?.results) populateSlider('onTheAir', onTheAir.results);
    if (popular?.results) populateSlider('popular', popular.results);
    if (topRated?.results) populateSlider('topRated', topRated.results);
    
    // 히어로 섹션 설정
    if (onTheAir?.results && onTheAir.results.length > 0) {
        heroShows = onTheAir.results.slice(0, 5);
        updateHero(heroShows[0]);
        
        // 10초마다 히어로 변경
        setInterval(rotateHero, 10000);
    }
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', init);

