package be.web_ban_sach.repository;

import be.web_ban_sach.entity.Publisher;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PublisherRepository extends JpaRepository<Publisher, Long> {

    Optional<Publisher> findByCode(String code);

    boolean existsByName(String name);
}
