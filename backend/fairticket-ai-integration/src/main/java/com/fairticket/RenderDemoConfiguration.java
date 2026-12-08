package com.fairticket;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("render-demo")
public class RenderDemoConfiguration {

    @Bean
    public FilterRegistrationBean<RenderDemoAccessFilter> renderDemoAccessFilter(
            @Value("${stagey.demo.auth.username:}") String username,
            @Value("${stagey.demo.auth.password:}") String password) {
        FilterRegistrationBean<RenderDemoAccessFilter> registration =
                new FilterRegistrationBean<>();
        registration.setFilter(new RenderDemoAccessFilter(username, password));
        registration.addUrlPatterns("/*");
        registration.setName("renderDemoAccessFilter");
        registration.setOrder(1);
        return registration;
    }
}
