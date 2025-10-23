import React , {createContext} from "react";

const context = createContext();

const contextProvider = context.Provider;
const contextConsumer = context.Consumer;

export {contextProvider,contextConsumer};