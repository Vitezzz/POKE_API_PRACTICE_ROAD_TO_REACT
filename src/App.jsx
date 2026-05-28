import { useState, useEffect, useReducer, useCallback } from "react";
import axios from "axios";
import "./App.css";
import { supabase } from "./utils/supabase.js";

const useStorageState = (key, initialState) => {
  const [value, setValue] = useState(localStorage.getItem(key) || initialState);

  useEffect(() => {
    localStorage.setItem(key, value);
  }, [value, key]);

  return [value, setValue];
};

const tableReducer = (state, action) => {
  switch (action.type) {
    case "POKES_FETCH_INIT":
      return {
        ...state,
        isLoading: true,
        isError: false,
      };
    case "POKES_FETCH_SUCCESS":
      return {
        ...state,
        isLoading: false,
        isError: false,
        data: action.payload,
      };
    case "POKES_FETCH_FAILURE":
      return {
        ...state,
        isLoading: false,
        isError: true,
      };
    default:
      throw new Error();
  }
};

const savePokemonReducer = (state, action) => {
  switch (action.type) {
    case "SHOW_POKE_FETCH_INIT":
      return {
        ...state,
        isLoading: true,
        isError: false,
      };
    case "SHOW_POKE_FETCH_SUCCESS":
      return {
        ...state,
        isLoading: false,
        isError: false,
        data: action.payload,
      };
    case "SHOW_POKE_FETCH_ERROR":
      return {
        ...state,
        isLoading: false,
        isError: true,
      };
    default:
      throw new Error();
  }
};

const App = () => {
  const [limit, setLimit] = useStorageState("pokemon", "151");
  const [pokemon, setPokemon] = useState("");
  const [gen, setGen] = useState([]);
  const [table, dispatchTable] = useReducer(tableReducer, {
    data: [],
    isLoading: false,
    isError: false,
  });
  const [showPoke, dispatchShowPoke] = useReducer(savePokemonReducer, {
    data: [],
    isLoading: false,
    isError: false,
  });
  const [activePanel, setActivePanel] = useState(null);
  const API_POKE_LIMIT = `https://pokeapi.co/api/v2/pokemon?limit=${limit}&offset=0`;
  const urlPokemonName = `https://pokeapi.co/api/v2/pokemon/${pokemon}`;

  const [url, setUrl] = useState(`${API_POKE_LIMIT}`);
  const [showPokeUrl, setShowPokeUrl] = useState("");

  const getIDFromURL = (url) => {
    if (!url) return null;

    const segments = url.split("/").filter(Boolean);
    //filter boolean elimina espacios vacios
    return segments[segments.length - 1];
    //segments toma el ultimo elemento del array
  };

  const handleFetchPokemon = useCallback(async () => {
    dispatchTable({ type: "POKES_FETCH_INIT" });

    try {
      const result = await axios.get(url);

      // Normalizamos los datos: si hay .results lo usamos. Si no, metemos el objeto en un []
      const normalizedData = result.data.results
        ? result.data.results.map((p) => ({
            ...p,
            id: getIDFromURL(p.url),
          }))
        : [result.data];

      dispatchTable({
        type: "POKES_FETCH_SUCCESS",
        payload: normalizedData,
      });
    } catch {
      dispatchTable({ type: "POKES_FETCH_FAILURE" });
    }
  }, [url]);

  const handleShowPokemonToSave = useCallback(async () => {
    if (showPokeUrl === "") return console.log("Peticion basura");

    dispatchShowPoke({ type: "SHOW_POKE_FETCH_INIT" });
    try {
      const res = await axios.get(showPokeUrl);

      dispatchShowPoke({
        type: "SHOW_POKE_FETCH_SUCCESS",
        payload: [res.data],
      });
    } catch (error) {
      console.log("Hubo un deam:" + error);
    }
  }, [showPokeUrl]);

  useEffect(() => {
    if (showPokeUrl) {
      handleShowPokemonToSave();
    }
  }, [showPokeUrl]);

  useEffect(() => {
    handleFetchPokemon();
  }, [handleFetchPokemon]);

  useEffect(() => {
    const fetchGens = async () => {
      try {
        const response = await axios.get(
          "https://pokeapi.co/api/v2/generation/",
        );
        setGen(response.data.results);
      } catch (error) {
        console.log(`Oops, surgio un error: ${error}`);
      }
    };
    fetchGens();
  }, []);

  const handleChangeSearch = (e) => {
    setLimit(e.target.value);
  };

  const handleChangeName = (e) => {
    setPokemon(e.target.value);
  };

  const handleSubmitPokemonLimit = () => {
    const newUrl = `https://pokeapi.co/api/v2/pokemon?limit=${limit}&offset=0`;
    setUrl(newUrl);
  };

  const handleSubmitPokemonName = () => {
    setUrl(urlPokemonName);
  };

  const handleSelectGen = (genUrl) => {
    setUrl(genUrl);
  };

  const handleReset = () => {
    const newUrl = `https://pokeapi.co/api/v2/pokemon?limit=151&offset=0`;
    setUrl(newUrl);
  };

  const handleShowPokemon = () => {
    setShowPokeUrl(urlPokemonName);
  };

  /* Seccion Supabase */

  const [miData, setMiData] = useState(null);

  const handlePokeSavedData = async () => {
    const { data, error } = await supabase.from("pokemon_team").select();
    if (error) console.error(error);
    setMiData(data);
  };

  useEffect(() => {
    if (activePanel === "saved") {
      handlePokeSavedData();
    }
  }, [activePanel]);

  const handleRemovePokemon = async (id) => {
    const { error } = await supabase.from("pokemon_team").delete().eq("id", id);

    if (error) {
      alert("Error al eliminar" + error.message);
    } else {
      alert("Pokemon eliminado");
      handlePokeSavedData();
    }
  };

  /*---------------------*/

  return (
    <>
      <h1>Pokemon API</h1>
      <InputWithLabel
        handleChangeSearch={handleChangeSearch}
        handleSubmitPokemonLimit={handleSubmitPokemonLimit}
        handleChangeName={handleChangeName}
        handleSubmitPokemonName={handleSubmitPokemonName}
        handleSelectGen={handleSelectGen}
        generation={gen}
      />
      <hr />
      <CreatePokeTeam
        isOpen={activePanel === "create"}
        onToggle={() =>
          setActivePanel(activePanel === "create" ? null : "create")
        }
        handleChangeName={handleChangeName}
        handleShowPokemon={handleShowPokemon}
        pokes={showPoke.data}
        pokemon={pokemon}
        setPokemon={setPokemon}
      />
      <ShowPokeSaved
        isOpen={activePanel === "saved"}
        onToggle={() =>
          setActivePanel(activePanel === "saved" ? null : "saved")
        }
        savedData={miData}
        onRemovePokemon={handleRemovePokemon}
      />
      <br />
      <button onClick={handleReset}>Refresh</button>
      <br />
      {Number(limit) > 151 ? (
        <p>
          Cuidado pavo estas cruzaste los limites de la GEN 1 esta GEN solo
          cuenta con 151 pokemons!!!
        </p>
      ) : (
        <>
          {table.isLoading && <p>Cargando pokemones... </p>}
          {table.isError && <p>Error al cargar. Intenta de nuevo</p>}
          {!table.isLoading && !table.isError && <Table pokes={table.data} />}
        </>
      )}
    </>
  );
};

const CreatePokeTeam = ({
  isOpen,
  onToggle,
  handleChangeName,
  handleShowPokemon,
  pokes,
  pokemon,
  setPokemon,
}) => {
  return (
    <>
      <div>
        <button onClick={onToggle}>
          {!isOpen ? <p>Agregar a equipo: </p> : <p>Cerrar Ventana</p>}
        </button>
      </div>
      {isOpen && (
        <div className="poke-card">
          <InputsPokemonTeam
            handleChangeName={handleChangeName}
            handleShowPokemon={handleShowPokemon}
            pokes={pokes}
            pokemon={pokemon}
            setPokemon={setPokemon}
          />
        </div>
      )}
    </>
  );
};

const ShowPokeSaved = ({ isOpen, onToggle, savedData, onRemovePokemon }) => {
  return (
    <div>
      <button onClick={onToggle}>
        {isOpen ? (
          <label>Cerrar Mi Lista </label>
        ) : (
          <label>Ver mi lista</label>
        )}{" "}
      </button>
      {isOpen && (
        <div className="poke-card">
          <h3>Mis pokemos guardados :</h3>
          <PersonalTable data={savedData} onRemovePokemon={onRemovePokemon} />
        </div>
      )}
    </div>
  );
};

const PersonalTable = ({ data, onRemovePokemon }) => {
  if (!data) {
    return <p>Cargando...</p>;
  }

  if (data.length === 0) {
    return <p>Sin pokemones guardados aun...</p>;
  }

  const [pokemonSelected, setPokemonSelected] = useState(null);

  const handlePokemonData = (pokemon) => {
    setPokemonSelected(pokemon);
  };

  return (
    <>
      <PokemonDetails data={pokemonSelected} />
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Foto</th>
            <th>Fecha de creacion</th>
            <th>Opciones</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <Cell_PT
              key={item.id}
              item={item}
              onRemovePokemon={onRemovePokemon}
              onPokemonData={handlePokemonData}
            />
          ))}
        </tbody>
      </table>
    </>
  );
};

const PokemonDetails = ({ data }) => {
  if (!data) return <h3>No se encontraron datos</h3>;
  const joinedTypes = data.types.join(',')

  return (
    <div className="poke-info">
      <h2>{data.name}</h2>
      <li>
        <ul><img src={data.url_image} alt={data.name} /></ul>
        <ul>[{joinedTypes}]</ul>
        <ul>{data.stats}</ul>
      </li>
    </div>
  );
};

const Cell_PT = ({ item, onRemovePokemon, onPokemonData }) => {
  const joinedTypes = item.types.join(",");

  const handleRemovePokemon = () => {
    onRemovePokemon(item.id);
  };

  const handlePokemonData = () => {
    onPokemonData(item);
  };

  const [toggle, setToggle] = useState(false);

  return (
    <>
      <tr>
        <td>{item.pokemon_id}</td>
        <td>{item.name}</td>
        <td>{joinedTypes}</td>
        <td>
          <img src={item.url_image} alt={item.name} />
        </td>
        <td>
          {new Date(item.date_created).toLocaleDateString("es-ES", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}
        </td>
        <td>
          <button onClick={handlePokemonData}>Ver mas</button>
          <button onClick={handleRemovePokemon}>Eliminar</button>
        </td>
      </tr>
    </>
  );
};

const InputsPokemonTeam = ({
  handleChangeName,
  handleShowPokemon,
  pokes,
  pokemon,
  setPokemon,
}) => {
  const [click, setClick] = useState(false);

  //Valor derivado , se recalcula solo cuando pokes o pokemon cambian
  const pokemonFounded =
    pokes.length > 0 && pokemon.trim() !== ""
      ? pokes.some((p) => p.name?.toLowerCase() === pokemon.toLowerCase())
      : false;

  const handleLocatePokemon = () => {
    handleShowPokemon();
    setClick(true);
  };

  const handleSaveToSupabase = async () => {
    if (!pokemonFounded)
      return alert("Primero se debe buscar un pokemon , bobo.");

    const foundPokemon = pokes.find(
      (p) => p.name?.toLowerCase() === pokemon.toLowerCase(),
    );

    if (!foundPokemon) return alert("Pokemon no encontrado");

    const { data: pokemonsList, error } = await supabase
      .from("pokemon_team")
      .select("pokemon_id");

    if (error) throw error;

    const alreadyExists = pokemonsList.some(
      (p) => p.pokemon_id === foundPokemon.id,
    );

    if (alreadyExists) return alert("Este pokemon ya esta registrado");

    try {
      const dataToInsert = {
        pokemon_id: foundPokemon.id,
        name: foundPokemon.name,
        types: foundPokemon.types.map((t) => t.type.name),
        url_image: foundPokemon.sprites.front_default,
      };

      console.log("Guardando:", dataToInsert);

      const { data, error } = await supabase
        .from("pokemon_team")
        .insert([dataToInsert])
        .select();

      if (error) throw error;

      alert(`${foundPokemon.name} guardado`);
      console.log("Guardado exitoso", data);
      setPokemon("");
      setClick(false);
    } catch (error) {
      alert("Error al guardar: " + error.message);
    }
  };

  return (
    <fieldset>
      <legend>Pokemon Data: </legend>
      <label>Nombre del pokemon: </label>
      <input
        type="text"
        placeholder="Escribe un nombre"
        onChange={handleChangeName}
        value={pokemon}
      />
      <button onClick={handleLocatePokemon}>Localizar</button>
      {pokemonFounded ? (
        <>
          <Table pokes={pokes} />
          <br />
          <button onClick={handleSaveToSupabase}>Agregar a equipo</button>
        </>
      ) : click ? (
        <p>Pokemon no localizado</p>
      ) : (
        <p>Inserte un nombre</p>
      )}
    </fieldset>
  );
};

const InputWithLabel = ({
  handleChangeSearch,
  handleSubmitPokemonLimit,
  handleChangeName,
  handleSubmitPokemonName,
  handleSelectGen,
  generation,
}) => (
  <div>
    <label>Total de Pokemones: </label>
    <input type="number" onChange={handleChangeSearch} />
    <button type="button" onClick={handleSubmitPokemonLimit}>
      Search
    </button>
    <Dropdown handleSelectGen={handleSelectGen} generation={generation} />
    <hr />
    <label>Pokemon a buscar: </label>
    <input type="text" onChange={handleChangeName} />
    <button onClick={handleSubmitPokemonName}>Search</button>
  </div>
);

const Dropdown = ({ handleSelectGen, generation }) => {
  return (
    <div>
      <label htmlFor="gen">Filtar por generaciones: </label>
      <select
        id="gen"
        name="gen"
        onChange={(e) => handleSelectGen(e.target.value)}
      >
        <option value="">Selecciona una gen</option>
        {generation.map((gen) => (
          <option key={gen.name} value={gen.url}>
            {gen.name.toUpperCase()}
          </option>
        ))}
      </select>
    </div>
  );
};
const Table = ({ pokes }) => (
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Pokemon</th>
        <th>Foto</th>
      </tr>
    </thead>
    <tbody>
      {pokes.map((cell) => (
        <Cell key={cell.name} value={cell} />
      ))}
    </tbody>
  </table>
);

const Cell = ({ value }) => {
  const id = value.id || "N/A";

  const imageUrl = value.id
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${value.id}.png`
    : "";

  return (
    <tr>
      <td>#{id}</td>
      <td>{value.name}</td>
      <td>
        <img src={imageUrl} />
      </td>
    </tr>
  );
};

export default App;
