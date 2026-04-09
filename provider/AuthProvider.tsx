import { supabase } from "@/lib/supabase";
import { Session } from "@supabase/supabase-js";
import { createContext, PropsWithChildren, useContext, useEffect, useState } from "react";

type AuthData = {
    session: Session | null;
    loading: boolean;
}

const AuthContext = createContext<AuthData>({
    session: null,
    loading: true,
});

export default function AuthProvider({children}: PropsWithChildren) {
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    // Create driver profile if it doesn't exist
    const ensureDriverProfile = async (userId: string, userEmail: string | undefined) => {
        try {
            // Check if driver profile exists
            const { data: driver, error } = await supabase
                .from('drivers')
                .select('*')
                .eq('user_id', userId)
                .single();

            // If no driver profile exists, create one
            if (error && error.code === 'PGRST116') {
                console.log('Creating driver profile for user:', userId);
                const { error: createError } = await supabase
                    .from('drivers')
                    .insert([{ user_id: userId, name: userEmail || 'Driver' }]);

                if (createError) {
                    console.error('Error creating driver profile:', createError);
                } else {
                    console.log('Driver profile created successfully');
                }
            } else if (driver) {
                console.log('Driver profile already exists');
            }
        } catch (err) {
            console.error('Error in ensureDriverProfile:', err);
        }
    };

    useEffect(() => {
        const fetchSession = async() => {
            const { data } = await supabase.auth.getSession();
            setSession(data.session);
            
            // Create driver profile if user is logged in
            if (data.session?.user) {
                await ensureDriverProfile(data.session.user.id, data.session.user.email);
            }
            
            setLoading(false);
        };
        fetchSession();
        
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange(async (_event, session) => {
            setSession(session);
            
            // Create driver profile when user signs in/up
            if (session?.user) {
                await ensureDriverProfile(session.user.id, session.user.email);
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [])

    return (
        <AuthContext.Provider value={{session, loading}}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext);