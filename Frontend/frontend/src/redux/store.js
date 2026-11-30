import {combineReducers, configureStore} from "@reduxjs/toolkit";
import userReducer from "./userSlice.js"
import messageReducer from "./messageSlice.js";
import socketReducer from "./socketSlice.js"
import uiReducer from "./uiSlice.js"

import {
    persistReducer,
    createMigrate,
    FLUSH,
    REHYDRATE,
    PAUSE,
    PERSIST,
    PURGE,
    REGISTER,
} from 'redux-persist';
import storage from 'redux-persist/lib/storage'

const persistConfig = {
    key: 'root',
    version: 2,
    storage,
    blacklist: ['socket', 'ui', 'message'],
    migrate: createMigrate({
        2: ({ message, ...persisted }) => persisted,
    }),

}

const rootReducer = combineReducers({
    user: userReducer,
    message: messageReducer,
    socket: socketReducer,
    ui: uiReducer,
})

const persistedReducer = persistReducer(persistConfig, rootReducer)

const store = configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: {
                ignoredActions: [
                    FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER,
                    'socket/setSocket'  
                ],
                ignoredPaths: ['socket.socket'],  
            },
        }),
});

export default store;
