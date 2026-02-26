import { supabase } from '@/lib/supabase';
import { useAuth } from '@/provider/AuthProvider';
import { Link, Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import Button from '../components/Button';

const index = () => {
    const { session, loading } = useAuth();

    if (loading) {
        return <ActivityIndicator/>
    }

    if(!session) {
        return <Redirect href={'/sign-in'}/>
    }

    return (
        <View style={{flex: 1, justifyContent: 'center', padding: 10,}}>
            <Link href="/(auth)/sign-in" asChild>
                <Button text="Sign In" />
            </Link>

            <Link href="/(auth)/sign-up" asChild>
                <Button text="Sign-Up" />
            </Link>

            <Button onPress={() => supabase.auth.signOut()} text="Sign out"/>
        </View>
    );
};

export default index;