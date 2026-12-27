import { supabase } from "./supabaseClient";

export async function getMyUniverse() {
    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
        throw userError;
    }

    if (!user) {
        return null;
    }

    const { data: universe, error: universeError } = await supabase
        .from("universes")
        .select(
            "id, name, slug, description, visibility, created_at, updated_at"
        )
        .eq("owner_id", user.id)
        .eq("slug", "aaron")
        .maybeSingle();

    if (universeError) {
        throw universeError;
    }

    if (!universe) {
        return null;
    }

    const { data: galaxies, error: galaxiesError } = await supabase
        .from("galaxies")
        .select(
            "id, universe_id, name, slug, description, created_at, updated_at"
        )
        .eq("universe_id", universe.id)
        .order("name");

    if (galaxiesError) {
        throw galaxiesError;
    }

    const { data: holdings, error: holdingsError } = await supabase
        .from("collection_holdings")
        .select(
            "id, artifact_id, universe_id, galaxy_id, quantity, condition, acquisition_method, acquisition_date, notes, created_at"
        )
        .eq("universe_id", universe.id)
        .order("created_at");

    if (holdingsError) {
        throw holdingsError;
    }

    const artifactIds = [
        ...new Set((holdings || []).map((holding) => holding.artifact_id)),
    ];

    let artifacts = [];

    if (artifactIds.length > 0) {
        const { data, error: artifactsError } = await supabase
            .from("artifacts")
            .select(
                "id, title, subtitle, artifact_type, manufacturer, brand, release_year, series, set_name, card_number, variant, artist, subject, canonical_status"
            )
            .in("id", artifactIds);

        if (artifactsError) {
            throw artifactsError;
        }

        artifacts = data || [];
    }

    const artifactMap = new Map(
        artifacts.map((artifact) => [artifact.id, artifact])
    );

    const enrichedHoldings = (holdings || []).map((holding) => ({
        ...holding,
        artifact: artifactMap.get(holding.artifact_id) || null,
    }));

    const galaxiesWithHoldings = (galaxies || []).map((galaxy) => ({
        ...galaxy,
        holdings: enrichedHoldings.filter(
            (holding) => holding.galaxy_id === galaxy.id
        ),
    }));

    return {
        ...universe,
        galaxies: galaxiesWithHoldings,
    };
}

export async function addObjectToMyUniverse(artifactId) {
    if (!artifactId) {
        throw new Error("An Object is required.");
    }

    const universe = await getMyUniverse();

    if (!universe) {
        throw new Error("Your Universe could not be found.");
    }

    const galaxy = (universe.galaxies || []).find(
        (item) => item.slug === "gpk"
    );

    if (!galaxy) {
        throw new Error("Your GPK Galaxy could not be found.");
    }

    const existingHolding = (galaxy.holdings || []).find(
        (holding) => holding.artifact_id === artifactId
    );

    if (existingHolding) {
        return existingHolding;
    }

    const { data, error } = await supabase
        .from("collection_holdings")
        .insert({
            artifact_id: artifactId,
            universe_id: universe.id,
            galaxy_id: galaxy.id,
            quantity: 1,
        })
        .select(
            "id, artifact_id, universe_id, galaxy_id, quantity, condition, acquisition_method, acquisition_date, notes, created_at"
        )
        .single();

    if (error) {
        throw error;
    }

    return data;
}