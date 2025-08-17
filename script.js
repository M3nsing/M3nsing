document.addEventListener('DOMContentLoaded', () => {
    const tableBody = document.getElementById('pokemon-table-body');
    const searchBar = document.getElementById('search-bar');
    let allPokemonData = [];

    async function fetchAllPokemon() {
        try {
            const countResponse = await fetch('https://pokeapi.co/api/v2/pokemon');
            const countData = await countResponse.json();
            const count = countData.count;

            const response = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${count}`);
            const data = await response.json();
            const pokemonPromises = data.results.map(pokemon => fetchPokemonDetails(pokemon.url));
            allPokemonData = await Promise.all(pokemonPromises);
            displayPokemon(allPokemonData);
        } catch (error) {
            console.error('Error fetching Pokémon list:', error);
        }
    }

    async function fetchPokemonDetails(url) {
        try {
            const response = await fetch(url);
            const pokemon = await response.json();
            const speciesResponse = await fetch(pokemon.species.url);
            const species = await speciesResponse.json();

            const types = pokemon.types.map(typeInfo => typeInfo.type.name);
            const weaknesses = await fetchTypeWeaknesses(types);

            return {
                id: pokemon.id,
                name: pokemon.name,
                image: pokemon.sprites.front_default,
                types: types,
                weaknesses: weaknesses,
                hp: pokemon.stats[0].base_stat,
                attack: pokemon.stats[1].base_stat,
                defense: pokemon.stats[2].base_stat,
                'special-attack': pokemon.stats[3].base_stat,
                'special-defense': pokemon.stats[4].base_stat,
                speed: pokemon.stats[5].base_stat,
                'catch-rate': species.capture_rate,
            };
        } catch (error) {
            console.error('Error fetching Pokémon details:', error);
        }
    }

    async function fetchTypeWeaknesses(types) {
        const weaknesses = new Set();
        for (const type of types) {
            try {
                const response = await fetch(`https://pokeapi.co/api/v2/type/${type}`);
                const data = await response.json();
                data.damage_relations.double_damage_from.forEach(weakness => {
                    weaknesses.add(weakness.name);
                });
            } catch (error) {
                console.error(`Error fetching weaknesses for type ${type}:`, error);
            }
        }
        return Array.from(weaknesses);
    }

    function displayPokemon(pokemonData) {
        tableBody.innerHTML = '';
        pokemonData.forEach(pokemon => {
            const row = document.createElement('tr');
            const catchRateFull = pokemon['catch-rate'] / 3;
            const catchRateHalf = (2 * pokemon['catch-rate']) / 3;

            row.innerHTML = `
                <td>${pokemon.id}</td>
                <td>${pokemon.name}</td>
                <td><img src="${pokemon.image}" alt="${pokemon.name}"></td>
                <td>${pokemon.types.join(', ')}</td>
                <td>${pokemon.weaknesses.join(', ')}</td>
                <td>${pokemon.hp}</td>
                <td>${pokemon.attack}</td>
                <td>${pokemon.defense}</td>
                <td>${pokemon['special-attack']}</td>
                <td>${pokemon['special-defense']}</td>
                <td>${pokemon.speed}</td>
                <td>${catchRateFull.toFixed(2)}</td>
                <td>${catchRateHalf.toFixed(2)}</td>
            `;
            tableBody.appendChild(row);
        });
    }

    let sortState = {};

    document.querySelectorAll('#pokemon-table th[data-sort]').forEach(header => {
        header.addEventListener('click', () => {
            const sortKey = header.dataset.sort;
            const sortDirection = sortState[sortKey] === 'asc' ? 'desc' : 'asc';
            sortState = { [sortKey]: sortDirection };

            allPokemonData.sort((a, b) => {
                let valA = a[sortKey];
                let valB = b[sortKey];

                if (sortKey === 'name' || sortKey === 'type' || sortKey === 'weakness') {
                    valA = valA.toString();
                    valB = valB.toString();
                }

                if (valA < valB) {
                    return sortDirection === 'asc' ? -1 : 1;
                }
                if (valA > valB) {
                    return sortDirection === 'asc' ? 1 : -1;
                }
                return 0;
            });

            displayPokemon(allPokemonData);
        });
    });

    searchBar.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filteredPokemon = allPokemonData.filter(pokemon => {
            return pokemon.name.toLowerCase().includes(searchTerm);
        });
        displayPokemon(filteredPokemon);
    });

    fetchAllPokemon();
});
